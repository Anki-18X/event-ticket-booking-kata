import cors from 'cors';
import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { env } from './config/env';
import { createDatabase } from './db/database';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorMiddleware';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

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
  const eventRepository = new EventRepository(db);

  const authService = new AuthService(userRepository, env.jwtSecret);
  const eventService = new EventService(eventRepository);
  const authenticate = createAuthMiddleware(env.jwtSecret);

  const app = express();
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', createEventRouter(eventService, authenticate));
  app.use(errorHandler);

  return { app, db };
}
