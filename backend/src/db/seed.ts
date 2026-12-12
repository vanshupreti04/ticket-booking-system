import bcrypt from 'bcryptjs';
import { config } from '../config';
import { PgDatabase } from './database';
import { migrate } from './migrate';

const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const SAMPLE_EVENTS = [
  { code: 'CON-001', name: 'Midnight Echoes Live', venue: 'Phoenix Arena, Chennai', category: 'concert', date: days(12), price: 1499, seats: 250 },
  { code: 'CON-002', name: 'Indie Sunset Sessions', venue: 'Marina Open Air Stage', category: 'concert', date: days(25), price: 799, seats: 400 },
  { code: 'CNF-001', name: 'DevSummit India 2027', venue: 'Chennai Trade Centre', category: 'conference', date: days(40), price: 4999, seats: 600 },
  { code: 'CNF-002', name: 'AI in Healthcare Forum', venue: 'Taj Convention Hall', category: 'conference', date: days(18), price: 2999, seats: 150 },
  { code: 'SPT-001', name: 'Premier Kabaddi Finals', venue: 'Jawaharlal Nehru Stadium', category: 'sports', date: days(9), price: 499, seats: 1200 },
  { code: 'SPT-002', name: 'City Marathon Expo', venue: 'Island Grounds', category: 'sports', date: days(30), price: 299, seats: 80 },
  { code: 'THR-001', name: 'The Last Monsoon (Play)', venue: 'Museum Theatre', category: 'theatre', date: days(6), price: 650, seats: 120 },
  { code: 'THR-002', name: 'Comedy Night: Laugh Riot', venue: 'Narada Gana Sabha', category: 'theatre', date: days(3), price: 550, seats: 5 },
] as const;

/** Creates the first admin (from env) and a few sample events. Safe to run repeatedly. */
async function seed() {
  const db = new PgDatabase();
  try {
    await migrate(db);

    const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
    const password = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
    const hash = await bcrypt.hash(password, config.bcryptRounds);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO UPDATE SET role = 'admin'`,
      [process.env.ADMIN_NAME ?? 'Site Admin', email, hash],
    );

    for (const e of SAMPLE_EVENTS) {
      await db.query(
        `INSERT INTO events (code, name, venue, category, event_date, price, seats_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (code) DO NOTHING`,
        [e.code, e.name, e.venue, e.category, e.date, e.price, e.seats],
      );
    }
    console.log(`Seeded admin (${email}) and ${SAMPLE_EVENTS.length} sample events.`);
  } finally {
    await db.close();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
