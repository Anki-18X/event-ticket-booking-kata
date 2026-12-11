import cors from 'cors';
import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { env } from './config/env';
import { createDatabase } from './db/database';
import { errorHandler } from './middleware/errorMiddleware';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { AuthService } from './services/authService';

export interface AppInstance {
  app: express.Express;
  db: DatabaseSync;
}

/**
 * Application factory that wires database, repositories, services, and Express routes.
 */
export function createApp(dbPath: string = env.dbPath): AppInstance {
  const db = createDatabase(dbPath);
  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository, env.jwtSecret);

  const app = express();
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));
  app.use(errorHandler);

  return { app, db };
}
