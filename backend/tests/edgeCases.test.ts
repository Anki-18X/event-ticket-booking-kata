import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { seedDatabase } from '../src/db/seed';
import { createTestUser } from './helpers/authHelper';
import { createTempDbPath } from './helpers/testDb';

describe('Edge Cases, Seed & Health Checks', () => {
  let cleanup: () => void;
  let app: ReturnType<typeof createApp>['app'];
  let db: ReturnType<typeof createApp>['db'];
  let userToken: string;

  beforeEach(() => {
    const tempDb = createTempDbPath('edge-test');
    cleanup = tempDb.cleanup;
    ({ app, db } = createApp(tempDb.dbPath));
    userToken = createTestUser(db, { role: 'user', email: 'edge@test.com' }).token;
  });

  afterEach(() => {
    db.close();
    cleanup();
  });

  it('responds ok on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects malformed or tampered JWT tokens with 401', async () => {
    const malformed = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer not-a-real-jwt');
    expect(malformed.status).toBe(401);

    const emptyBearer = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer   ');
    expect(emptyBearer.status).toBe(401);
  });

  it('rejects invalid numeric route IDs and invalid search ranges with 400', async () => {
    const badEventId = await request(app)
      .post('/api/events/abc/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(badEventId.status).toBe(400);

    const badCancelId = await request(app)
      .post('/api/bookings/0/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badCancelId.status).toBe(400);

    const missingCancel = await request(app)
      .post('/api/bookings/9999/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(missingCancel.status).toBe(404);

    const badPriceRange = await request(app)
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badPriceRange.status).toBe(400);

    const badDateRange = await request(app)
      .get(
        '/api/events/search?startDate=2027-05-10T00:00:00Z&endDate=2027-05-01T00:00:00Z'
      )
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDateRange.status).toBe(400);
  });

  it('seeds users and upcoming events idempotently', async () => {
    seedDatabase(db);
    seedDatabase(db);

    const loginAdmin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventbook.com',
      password: 'Admin@123'
    });
    expect(loginAdmin.status).toBe(200);
    expect(loginAdmin.body.user.role).toBe('admin');

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${loginAdmin.body.token}`);
    expect(eventsRes.status).toBe(200);
    expect(eventsRes.body.events.length).toBeGreaterThanOrEqual(6);
  });
});
