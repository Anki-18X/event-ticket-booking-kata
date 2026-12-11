import type { DatabaseSync } from 'node:sqlite';
import type { User, UserRole } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?'
    );
    const row = stmt.get(email) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  }

  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
  }): User {
    const createdAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO users (name, email, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.name,
      data.email,
      data.passwordHash,
      data.role,
      createdAt
    );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created user');
    }
    return created;
  }
}
