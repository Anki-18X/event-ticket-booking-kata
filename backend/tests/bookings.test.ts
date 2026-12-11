import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createTestUser } from './helpers/authHelper';
import { createTempDbPath } from './helpers/testDb';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seat Management API', () => {
  let cleanup: () => void;
  let app: ReturnType<typeof createApp>['app'];
  let db: ReturnType<typeof createApp>['db'];
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  beforeEach(() => {
    const tempDb = createTempDbPath('bookings-test');
    cleanup = tempDb.cleanup;
    ({ app, db } = createApp(tempDb.dbPath));
    adminToken = createTestUser(db, { role: 'admin', email: 'admin@book.com' }).token;
    userToken = createTestUser(db, { role: 'user', email: 'alice@book.com' }).token;
    otherUserToken = createTestUser(db, { role: 'user', email: 'bob@book.com' }).token;
  });

  afterEach(() => {
    db.close();
    cleanup();
  });

  async function createEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        name: 'Jazz Night Live',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 45.5,
        seatsAvailable: 10,
        ...overrides
      });
    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores confirmed status, and decrements seats', async () => {
      const event = await createEvent({ ticketPrice: 45.5, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        eventId: event.id,
        tickets: 3,
        totalPrice: 136.5,
        status: 'confirmed'
      });
      expect(res.body.booking.bookedAt).toBeTypeOf('string');
      expect(res.body.seatsAvailable).toBe(7);

      // Even if admin updates ticket price later, existing booking preserves original totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(136.5);
    });

    it('rejects non-integer, zero, negative, or over-capacity ticket counts without changing seats', async () => {
      const event = await createEvent({ seatsAvailable: 5 });

      for (const invalidTickets of [0, -2, 1.5, '2', 6]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: invalidTickets });

        expect(res.status).toBe(400);
        expect(res.body.error).toBeTypeOf('string');
      }

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events[0].seatsAvailable).toBe(5);
    });

    it('rejects booking for an event whose date and time have already passed', async () => {
      const pastEvent = await createEvent({ dateTime: pastIso(1), seatsAvailable: 20 });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const res = await request(app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin users with 403', async () => {
      const event = await createEvent({ seatsAvailable: 10 });

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const badInput = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badInput.status).toBe(400);

      const ok = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(ok.status).toBe(200);
      expect(ok.body.event.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only bookings belonging to the authenticated user with event details', async () => {
      const event = await createEvent({ eventCode: 'MY-EVT-1', seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 4 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.bookings).toHaveLength(1);
      expect(aliceRes.body.bookings[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
        eventCode: 'MY-EVT-1',
        eventName: 'Jazz Night Live'
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a confirmed booking, returns seats to the event, and prevents double cancellation', async () => {
      const event = await createEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      // Verify seats were not double-refunded
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('prevents another user (or admin) from cancelling someone else booking', async () => {
      const event = await createEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.booking.id;

      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);
    });

    it('rejects cancellation once the event has already started', async () => {
      // Create an event starting shortly in the future, book it, then backdate event in DB
      const event = await createEvent({ dateTime: futureIso(1), seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.booking.id;

      // Simulate time passing so event is now in the past
      db.prepare('UPDATE events SET date_time = ? WHERE id = ?').run(
        pastIso(1),
        event.id
      );

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
