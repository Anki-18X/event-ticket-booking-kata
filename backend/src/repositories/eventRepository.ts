import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { EventRecord } from '../types';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

function mapEventRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

const SELECT_EVENT_COLUMNS = `
  id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
`;

export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventRecord | null {
    const stmt = this.db.prepare(
      `SELECT ${SELECT_EVENT_COLUMNS} FROM events WHERE id = ?`
    );
    const row = stmt.get(id) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findByEventCodeIgnoreCase(eventCode: string): EventRecord | null {
    const stmt = this.db.prepare(
      `SELECT ${SELECT_EVENT_COLUMNS} FROM events WHERE LOWER(event_code) = LOWER(?)`
    );
    const row = stmt.get(eventCode) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    const stmt = this.db.prepare(
      `SELECT ${SELECT_EVENT_COLUMNS} FROM events WHERE date_time > ? ORDER BY date_time ASC`
    );
    const rows = stmt.all(nowIso) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  findAll(): EventRecord[] {
    const stmt = this.db.prepare(
      `SELECT ${SELECT_EVENT_COLUMNS} FROM events ORDER BY date_time ASC`
    );
    const rows = stmt.all() as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const clauses: string[] = [];
    const params: SQLInputValue[] = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(nowIso);
    }
    if (filters.name) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }
    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }
    if (filters.category) {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }
    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const stmt = this.db.prepare(
      `SELECT ${SELECT_EVENT_COLUMNS} FROM events ${whereClause} ORDER BY date_time ASC`
    );
    const rows = stmt.all(...params) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  create(data: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }): EventRecord {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.eventCode,
      data.name,
      data.venue,
      data.category,
      data.dateTime,
      data.ticketPrice,
      data.seatsAvailable,
      now,
      now
    );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created event');
    }
    return created;
  }

  update(
    id: number,
    data: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }
  ): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE events
      SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?, updated_at = ?
      WHERE id = ?
    `);
    const result = stmt.run(
      data.eventCode,
      data.name,
      data.venue,
      data.category,
      data.dateTime,
      data.ticketPrice,
      data.seatsAvailable,
      updatedAt,
      id
    );
    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM events WHERE id = ?');
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }

  adjustSeats(id: number, delta: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE events
      SET seats_available = seats_available + ?, updated_at = ?
      WHERE id = ? AND (seats_available + ?) >= 0
    `);
    const result = stmt.run(delta, updatedAt, id, delta);
    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }
}
