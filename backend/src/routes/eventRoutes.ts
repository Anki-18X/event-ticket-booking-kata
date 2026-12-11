import { type RequestHandler, Router } from 'express';
import { requireAdmin } from '../middleware/authMiddleware';
import type { BookingService } from '../services/bookingService';
import type { EventService } from '../services/eventService';
import type { AuthenticatedRequest } from '../types';
import { parseIdParam } from '../utils/validation';

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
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
      const id = parseIdParam(req.params.id, 'event');
      const event = eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'event');
      eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/book', (req: AuthenticatedRequest, res, next) => {
    try {
      const eventId = parseIdParam(req.params.id, 'event');
      const result = bookingService.bookTickets(
        req.user!.userId,
        eventId,
        req.body?.tickets
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/add-seats', requireAdmin, (req, res, next) => {
    try {
      const eventId = parseIdParam(req.params.id, 'event');
      const event = bookingService.addSeatsToEvent(eventId, req.body?.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
