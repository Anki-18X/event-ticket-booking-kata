import type { BookingRepository } from '../repositories/bookingRepository';
import type { EventRepository } from '../repositories/eventRepository';
import {
  type BookingRecord,
  type BookingWithEvent,
  type EventRecord,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../types';
import { requirePositiveInt, roundCurrency } from '../utils/validation';

export interface BookTicketsResult {
  booking: BookingRecord;
  seatsAvailable: number;
}

export interface CancelBookingResult {
  booking: BookingRecord;
  seatsAvailable: number;
}

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository
  ) {}

  bookTickets(
    userId: number,
    eventId: number,
    rawTickets: unknown
  ): BookTicketsResult {
    const tickets = requirePositiveInt(rawTickets, 'Ticket count');

    return this.bookingRepository.runInTransaction(() => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      this.assertEventUpcoming(event, 'Cannot book tickets for a past or started event');

      if (tickets > event.seatsAvailable) {
        throw new ValidationError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      const updatedEvent = this.eventRepository.adjustSeats(eventId, -tickets);
      if (!updatedEvent) {
        throw new ValidationError('Insufficient seats available');
      }

      const totalPrice = roundCurrency(event.ticketPrice * tickets);
      const booking = this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice
      });

      return {
        booking,
        seatsAvailable: updatedEvent.seatsAvailable
      };
    });
  }

  addSeatsToEvent(eventId: number, rawSeats: unknown): EventRecord {
    const seats = requirePositiveInt(rawSeats, 'Seats');
    const existing = this.eventRepository.findById(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updated = this.eventRepository.adjustSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  getMyBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvents(userId);
  }

  cancelBooking(userId: number, bookingId: number): CancelBookingResult {
    return this.bookingRepository.runInTransaction(() => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made a booking can cancel it');
      }

      if (booking.status === 'cancelled') {
        throw new ValidationError('Booking is already cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      this.assertEventUpcoming(
        event,
        'Cannot cancel a booking after the event has already started'
      );

      const cancelled = this.bookingRepository.markCancelled(bookingId);
      if (!cancelled) {
        throw new ValidationError('Booking is already cancelled');
      }

      const updatedEvent = this.eventRepository.adjustSeats(
        event.id,
        booking.tickets
      );
      if (!updatedEvent) {
        throw new NotFoundError('Associated event not found');
      }

      return {
        booking: cancelled,
        seatsAvailable: updatedEvent.seatsAvailable
      };
    });
  }

  private assertEventUpcoming(event: EventRecord, message: string): void {
    if (new Date(event.dateTime) <= new Date()) {
      throw new ValidationError(message);
    }
  }
}
