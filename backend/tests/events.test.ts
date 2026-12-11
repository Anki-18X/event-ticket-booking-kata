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

describe('Events API (/api/events)', () => {
  let cleanup: () => void;
  let app: ReturnType<typeof createApp>['app'];
  let db: ReturnType<typeof createApp>['db'];
  let adminToken: string;
  let userToken: string;

  beforeEach(() => {
    const tempDb = createTempDbPath('events-test');
    cleanup = tempDb.cleanup;
    ({ app, db } = createApp(tempDb.dbPath));
    adminToken = createTestUser(db, { role: 'admin', email: 'admin@test.com' }).token;
    userToken = createTestUser(db, { role: 'user', email: 'user@test.com' }).token;
  });

  afterEach(() => {
    db.close();
    cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects event creation, update, and deletion by non-admin users with 403', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event with unique eventCode', async () => {
      const dateTime = futureIso(10);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-2027-01',
          name: 'TypeScript Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime,
          ticketPrice: 149.99,
          seatsAvailable: 250
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CON-2027-01',
        name: 'TypeScript Summit',
        venue: 'Convention Center',
        category: 'conference',
        ticketPrice: 149.99,
        seatsAvailable: 250
      });
      expect(res.body.event.id).toBeTypeOf('number');
    });

    it('rejects duplicate event codes (case-insensitive) with 409 Conflict', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP-1',
          name: 'First Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureIso(3),
          ticketPrice: 40,
          seatsAvailable: 50
        });

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'evt-dup-1',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'theatre',
          dateTime: futureIso(4),
          ticketPrice: 60,
          seatsAvailable: 80
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/code/i);
    });

    it('rejects invalid price, negative seats, or missing required fields with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Invalid Seats',
          venue: 'Hall',
          category: 'sports',
          dateTime: futureIso(2),
          ticketPrice: -10,
          seatsAvailable: 10
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events ordered chronologically', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Yesterday Show',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 20
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-02',
          name: 'Later Concert',
          venue: 'Stadium',
          category: 'concert',
          dateTime: futureIso(12),
          ticketPrice: 80,
          seatsAvailable: 100
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-01',
          name: 'Sooner Conference',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: futureIso(3),
          ticketPrice: 120,
          seatsAvailable: 50
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('FUT-01');
      expect(res.body.events[1].eventCode).toBe('FUT-02');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const seed = [
        {
          eventCode: 'SRCH-1',
          name: 'Symphony Orchestra',
          venue: 'Grand Opera House',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 95,
          seatsAvailable: 120
        },
        {
          eventCode: 'SRCH-2',
          name: 'AI Developers Conference',
          venue: 'Metro Convention',
          category: 'conference',
          dateTime: futureIso(15),
          ticketPrice: 220,
          seatsAvailable: 300
        },
        {
          eventCode: 'SRCH-3',
          name: 'City Derby Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(25),
          ticketPrice: 45,
          seatsAvailable: 500
        }
      ];

      for (const evt of seed) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=symphony')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('SRCH-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('SRCH-3');

      const byCategory = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SRCH-2');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.body.events).toHaveLength(2);

      const byDate = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureIso(10))}&endDate=${encodeURIComponent(futureIso(20))}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates an event and rejects colliding eventCode with another event', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Original Show',
          venue: 'Stage 1',
          category: 'theatre',
          dateTime: futureIso(5),
          ticketPrice: 55,
          seatsAvailable: 60
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-2',
          name: 'Another Show',
          venue: 'Stage 2',
          category: 'theatre',
          dateTime: futureIso(6),
          ticketPrice: 65,
          seatsAvailable: 70
        });

      const id = first.body.event.id;

      // Same eventCode on same event succeeds
      const okUpdate = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Updated Show Name',
          ticketPrice: 75
        });
      expect(okUpdate.status).toBe(200);
      expect(okUpdate.body.event.name).toBe('Updated Show Name');
      expect(okUpdate.body.event.ticketPrice).toBe(75);

      // Colliding eventCode with UPD-2 fails with 409
      const conflictUpdate = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'upd-2' });
      expect(conflictUpdate.status).toBe(409);
    });

    it('deletes an existing event and returns 404 for missing events', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Temp Event',
          venue: 'Pop-up Hall',
          category: 'concert',
          dateTime: futureIso(4),
          ticketPrice: 25,
          seatsAvailable: 30
        });

      const id = created.body.event.id;

      const delRes = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const delMissing = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delMissing.status).toBe(404);
    });
  });
});
