import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createTempDbPath } from './helpers/testDb';

describe('Auth API (/api/auth)', () => {
  let cleanup: () => void;
  let app: ReturnType<typeof createApp>['app'];
  let db: ReturnType<typeof createApp>['db'];

  beforeEach(() => {
    const tempDb = createTempDbPath('auth-test');
    cleanup = tempDb.cleanup;
    ({ app, db } = createApp(tempDb.dbPath));
  });

  afterEach(() => {
    db.close();
    cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.id).toBeTypeOf('number');
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('normalizes email casing and rejects duplicate registrations', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'Password123!'
      });

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'Password123!'
      });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/already/i);
    });

    it('always assigns regular user role even if role is sent in payload', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'Password123!',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects invalid email, empty name, or short password', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'Password123!'
      });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123'
      });
      expect(shortPass.status).toBe(400);

      const emptyName = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'bob@example.com',
        password: 'Password123!'
      });
      expect(emptyName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'SecretPass99'
      });
    });

    it('authenticates an existing user and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'CHARLIE@example.com',
        password: 'SecretPass99'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects invalid password or unknown email with 401', async () => {
      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'WrongPassword'
      });
      expect(wrongPass.status).toBe(401);

      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'SecretPass99'
      });
      expect(unknownUser.status).toBe(401);
    });

    it('rejects missing email or password with 400', async () => {
      const missingFields = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com'
      });
      expect(missingFields.status).toBe(400);
    });
  });
});
