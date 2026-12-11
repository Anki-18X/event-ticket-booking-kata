import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env';
import { EventRepository } from '../repositories/eventRepository';
import { UserRepository } from '../repositories/userRepository';
import { createDatabase } from './database';

function daysFromNowIso(days: number, hourUtc = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

/**
 * Seeds default demo accounts and sample upcoming events if they do not already exist.
 */
export function seedDatabase(db: DatabaseSync): void {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  if (!userRepo.findByEmail('admin@eventbook.com')) {
    userRepo.create({
      name: 'StagePass Admin',
      email: 'admin@eventbook.com',
      passwordHash: bcrypt.hashSync('Admin@123', 10),
      role: 'admin'
    });
  }

  if (!userRepo.findByEmail('user@eventbook.com')) {
    userRepo.create({
      name: 'Alex Rivera',
      email: 'user@eventbook.com',
      passwordHash: bcrypt.hashSync('User@123', 10),
      role: 'user'
    });
  }

  const sampleEvents = [
    {
      eventCode: 'CON-2027-NYE',
      name: 'Midnight Neon Symphony',
      venue: 'Grand Harmonic Hall',
      category: 'concert',
      dateTime: daysFromNowIso(5, 20),
      ticketPrice: 79.0,
      seatsAvailable: 140
    },
    {
      eventCode: 'CONF-2027-AI',
      name: 'Global Full-Stack & AI Summit',
      venue: 'Metro Convention Center',
      category: 'conference',
      dateTime: daysFromNowIso(12, 9),
      ticketPrice: 199.0,
      seatsAvailable: 320
    },
    {
      eventCode: 'SPT-2027-FIN',
      name: 'Premier League Championship Final',
      venue: 'National Arena Stadium',
      category: 'sports',
      dateTime: daysFromNowIso(18, 17),
      ticketPrice: 125.5,
      seatsAvailable: 48
    },
    {
      eventCode: 'THT-2027-HAM',
      name: 'The Glass Citadel (Live Theatre)',
      venue: 'Royal Lyric Theatre',
      category: 'theatre',
      dateTime: daysFromNowIso(24, 19),
      ticketPrice: 65.0,
      seatsAvailable: 15
    },
    {
      eventCode: 'CON-2027-SOLDOUT',
      name: 'Indie Acoustics Underground',
      venue: 'Velvet Basement Club',
      category: 'concert',
      dateTime: daysFromNowIso(9, 21),
      ticketPrice: 42.0,
      seatsAvailable: 0
    },
    {
      eventCode: 'CONF-2027-TDD',
      name: 'Clean Code & TDD Architecture Workshop',
      venue: 'Software Craftsmanship Hub',
      category: 'conference',
      dateTime: daysFromNowIso(30, 10),
      ticketPrice: 89.0,
      seatsAvailable: 75
    }
  ];

  for (const event of sampleEvents) {
    if (!eventRepo.findByEventCodeIgnoreCase(event.eventCode)) {
      eventRepo.create(event);
    }
  }
}

if (require.main === module) {
  const db = createDatabase(env.dbPath);
  seedDatabase(db);
  db.close();
  console.log('Database seeded successfully.');
}
