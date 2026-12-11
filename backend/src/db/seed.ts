import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env';
import { EventRepository } from '../repositories/eventRepository';
import { UserRepository } from '../repositories/userRepository';
import { createDatabase } from './database';

function daysFromNowIso(days: number, hourUtc = 13): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 30, 0, 0);
  return date.toISOString();
}

/**
 * Seeds default demo accounts and sample upcoming Indian events if they do not already exist.
 */
export function seedDatabase(db: DatabaseSync): void {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  if (!userRepo.findByEmail('admin@eventbook.com')) {
    userRepo.create({
      name: 'UtsavPass Admin',
      email: 'admin@eventbook.com',
      passwordHash: bcrypt.hashSync('Admin@123', 10),
      role: 'admin'
    });
  }

  if (!userRepo.findByEmail('user@eventbook.com')) {
    userRepo.create({
      name: 'Aarav Sharma',
      email: 'user@eventbook.com',
      passwordHash: bcrypt.hashSync('User@123', 10),
      role: 'user'
    });
  }

  const sampleEvents = [
    {
      eventCode: 'MUM-CON-01',
      name: 'Sufi & Classical Symphony Night',
      venue: 'NCPA Jamshed Bhabha Theatre, Mumbai',
      category: 'concert',
      dateTime: daysFromNowIso(5, 14),
      ticketPrice: 1499,
      seatsAvailable: 140
    },
    {
      eventCode: 'BLR-CONF-02',
      name: 'India Full-Stack & AI Summit',
      venue: 'BIEC Convention Centre, Bengaluru',
      category: 'conference',
      dateTime: daysFromNowIso(12, 4),
      ticketPrice: 2999,
      seatsAvailable: 320
    },
    {
      eventCode: 'BLR-SPT-03',
      name: 'T20 Premier Derby Clash',
      venue: 'M. Chinnaswamy Stadium, Bengaluru',
      category: 'sports',
      dateTime: daysFromNowIso(18, 14),
      ticketPrice: 2499,
      seatsAvailable: 48
    },
    {
      eventCode: 'DEL-THT-04',
      name: 'Mughal-e-Azam: The Grand Musical',
      venue: 'Siri Fort Auditorium, New Delhi',
      category: 'theatre',
      dateTime: daysFromNowIso(24, 13),
      ticketPrice: 1299,
      seatsAvailable: 15
    },
    {
      eventCode: 'JAI-CON-05',
      name: 'Jaipur Indie Acoustic Unplugged',
      venue: 'Jawahar Kala Kendra, Jaipur',
      category: 'concert',
      dateTime: daysFromNowIso(9, 13),
      ticketPrice: 799,
      seatsAvailable: 0
    },
    {
      eventCode: 'HYD-CONF-06',
      name: 'Clean Code & TDD Craftsmanship Workshop',
      venue: 'T-Hub Phase 2, Hyderabad',
      category: 'conference',
      dateTime: daysFromNowIso(30, 5),
      ticketPrice: 999,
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
