import type {
  EventRepository,
  EventSearchFilters
} from '../repositories/eventRepository';
import {
  ConflictError,
  type EventRecord,
  NotFoundError,
  ValidationError
} from '../types';
import {
  requireNonEmptyString,
  requireNonNegativeInt,
  requireNonNegativeNumber,
  requireValidIsoDate
} from '../utils/validation';

export interface CreateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export interface UpdateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  createEvent(input: CreateEventInput): EventRecord {
    const eventCode = requireNonEmptyString(input.eventCode, 'Event code');
    const name = requireNonEmptyString(input.name, 'Event name');
    const venue = requireNonEmptyString(input.venue, 'Venue');
    const category = requireNonEmptyString(input.category, 'Category').toLowerCase();
    const dateTime = requireValidIsoDate(input.dateTime, 'Date and time');
    const ticketPrice = requireNonNegativeNumber(input.ticketPrice, 'Ticket price');
    const seatsAvailable = requireNonNegativeInt(
      input.seatsAvailable,
      'Seats available'
    );

    const existing = this.eventRepository.findByEventCodeIgnoreCase(eventCode);
    if (existing) {
      throw new ConflictError(`Event code "${eventCode}" already exists`);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice: Math.round(ticketPrice * 100) / 100,
      seatsAvailable
    });
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  searchEvents(rawQuery: Record<string, unknown>, isAdmin = false): EventRecord[] {
    const filters: EventSearchFilters = {};

    if (typeof rawQuery.name === 'string' && rawQuery.name.trim()) {
      filters.name = rawQuery.name.trim();
    }
    if (typeof rawQuery.venue === 'string' && rawQuery.venue.trim()) {
      filters.venue = rawQuery.venue.trim();
    }
    if (typeof rawQuery.category === 'string' && rawQuery.category.trim()) {
      filters.category = rawQuery.category.trim().toLowerCase();
    }
    if (typeof rawQuery.startDate === 'string' && rawQuery.startDate.trim()) {
      filters.startDate = requireValidIsoDate(rawQuery.startDate, 'Start date');
    }
    if (typeof rawQuery.endDate === 'string' && rawQuery.endDate.trim()) {
      filters.endDate = requireValidIsoDate(rawQuery.endDate, 'End date');
    }
    if (
      filters.startDate &&
      filters.endDate &&
      new Date(filters.startDate) > new Date(filters.endDate)
    ) {
      throw new ValidationError('Start date cannot be after end date');
    }

    if (rawQuery.minPrice !== undefined && rawQuery.minPrice !== '') {
      const parsedMin = Number(rawQuery.minPrice);
      filters.minPrice = requireNonNegativeNumber(parsedMin, 'Minimum price');
    }
    if (rawQuery.maxPrice !== undefined && rawQuery.maxPrice !== '') {
      const parsedMax = Number(rawQuery.maxPrice);
      filters.maxPrice = requireNonNegativeNumber(parsedMax, 'Maximum price');
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('Minimum price cannot exceed maximum price');
    }

    if (isAdmin && rawQuery.includePast === 'true') {
      filters.includePast = true;
    }

    return this.eventRepository.search(filters, new Date().toISOString());
  }

  updateEvent(id: number, input: UpdateEventInput): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const eventCode =
      input.eventCode !== undefined
        ? requireNonEmptyString(input.eventCode, 'Event code')
        : existing.eventCode;
    const name =
      input.name !== undefined
        ? requireNonEmptyString(input.name, 'Event name')
        : existing.name;
    const venue =
      input.venue !== undefined
        ? requireNonEmptyString(input.venue, 'Venue')
        : existing.venue;
    const category =
      input.category !== undefined
        ? requireNonEmptyString(input.category, 'Category').toLowerCase()
        : existing.category;
    const dateTime =
      input.dateTime !== undefined
        ? requireValidIsoDate(input.dateTime, 'Date and time')
        : existing.dateTime;
    const ticketPrice =
      input.ticketPrice !== undefined
        ? Math.round(requireNonNegativeNumber(input.ticketPrice, 'Ticket price') * 100) / 100
        : existing.ticketPrice;
    const seatsAvailable =
      input.seatsAvailable !== undefined
        ? requireNonNegativeInt(input.seatsAvailable, 'Seats available')
        : existing.seatsAvailable;

    const codeOwner = this.eventRepository.findByEventCodeIgnoreCase(eventCode);
    if (codeOwner && codeOwner.id !== id) {
      throw new ConflictError(`Event code "${eventCode}" already exists`);
    }

    const updated = this.eventRepository.update(id, {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable
    });
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
