import { type RequestHandler, Router } from 'express';
import type { BookingService } from '../services/bookingService';
import type { AuthenticatedRequest } from '../types';
import { parseIdParam } from '../utils/validation';

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', (req: AuthenticatedRequest, res, next) => {
    try {
      const bookings = bookingService.getMyBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancel', (req: AuthenticatedRequest, res, next) => {
    try {
      const bookingId = parseIdParam(req.params.id, 'booking');
      const result = bookingService.cancelBooking(req.user!.userId, bookingId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
