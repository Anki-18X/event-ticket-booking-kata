import { type RequestHandler, Router } from 'express';
import { requireAdmin } from '../middleware/authMiddleware';
import type { EventService } from '../services/eventService';
import { type AuthenticatedRequest, ValidationError } from '../types';

function parseIdParam(rawId: string | string[] | undefined): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError('Invalid event ID');
  }
  return id;
}

export function createEventRouter(
  eventService: EventService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', (req: AuthenticatedRequest, res, next) => {
    try {
      const includePast =
        req.user?.role === 'admin' && req.query.includePast === 'true';
      const events = eventService.listUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/search', (req: AuthenticatedRequest, res, next) => {
    try {
      const isAdmin = req.user?.role === 'admin';
      const events = eventService.searchEvents(
        req.query as Record<string, unknown>,
        isAdmin
      );
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin, (req, res, next) => {
    try {
      const event = eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const event = eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
