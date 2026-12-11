import { createApp } from './app';
import { env } from './config/env';
import { seedDatabase } from './db/seed';

const { app, db } = createApp(env.dbPath);
seedDatabase(db);

app.listen(env.port, () => {
  console.log(`Event Ticket Booking API running on http://localhost:${env.port}`);
});
