import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../../src/config/env';
import { UserRepository } from '../../src/repositories/userRepository';
import type { PublicUser, UserRole } from '../../src/types';

export function createTestUser(
  db: DatabaseSync,
  options: {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  } = {}
): { user: PublicUser; token: string } {
  const repo = new UserRepository(db);
  const role = options.role ?? 'user';
  const email = (options.email ?? `${role}-${Date.now()}-${Math.random()}@example.com`).toLowerCase();
  const passwordHash = bcrypt.hashSync(options.password ?? 'Password123!', 4);

  const created = repo.create({
    name: options.name ?? (role === 'admin' ? 'Admin User' : 'Regular User'),
    email,
    passwordHash,
    role
  });

  const token = jwt.sign(
    {
      userId: created.id,
      email: created.email,
      name: created.name,
      role: created.role
    },
    env.jwtSecret,
    { expiresIn: '1h' }
  );

  const { passwordHash: _ignored, ...publicUser } = created;
  return { user: publicUser, token };
}
