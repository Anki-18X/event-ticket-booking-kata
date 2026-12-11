import type { DatabaseSync } from 'node:sqlite';
import type { BookingRecord, BookingStatus, BookingWithEvent } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status
  };
}

function mapBookingWithEventRow(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapBookingRow(row),
    eventCode: row.event_code,
    eventName: row.event_name,
    venue: row.venue,
    category: row.category,
    eventDateTime: row.event_date_time,
    ticketPrice: row.ticket_price
  };
}

export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  runInTransaction<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = work();
      this.db.exec('COMMIT;');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK;');
      throw error;
    }
  }

  findById(id: number): BookingRecord | null {
    const stmt = this.db.prepare(
      'SELECT id, user_id, event_id, tickets, total_price, booked_at, status FROM bookings WHERE id = ?'
    );
    const row = stmt.get(id) as BookingRow | undefined;
    return row ? mapBookingRow(row) : null;
  }

  findByUserIdWithEvents(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(`
      SELECT
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.booked_at,
        b.status,
        e.event_code,
        e.name AS event_name,
        e.venue,
        e.category,
        e.date_time AS event_date_time,
        e.ticket_price
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC, b.id DESC
    `);
    const rows = stmt.all(userId) as unknown as BookingWithEventRow[];
    return rows.map(mapBookingWithEventRow);
  }

  create(data: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
  }): BookingRecord {
    const bookedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
      VALUES (?, ?, ?, ?, ?, 'confirmed')
    `);
    const result = stmt.run(
      data.userId,
      data.eventId,
      data.tickets,
      data.totalPrice,
      bookedAt
    );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created booking');
    }
    return created;
  }

  markCancelled(id: number): BookingRecord | null {
    const stmt = this.db.prepare(`
      UPDATE bookings
      SET status = 'cancelled'
      WHERE id = ? AND status = 'confirmed'
    `);
    const result = stmt.run(id);
    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }
}
