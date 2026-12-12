import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../../src/app';
import { PgDatabase } from '../../src/db/database';

export const db = new PgDatabase();
export const app = createApp(db);

export const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

/** Wipes all data between tests so every test starts from a known state. */
export async function resetDb() {
  await db.query('TRUNCATE bookings, events, users RESTART IDENTITY CASCADE');
}

export async function closeDb() {
  await db.close();
}

export interface TestUser {
  id: string;
  token: string;
  email: string;
}

let counter = 0;

/** Registers a normal user through the public API. */
export async function createUser(overrides: Partial<{ name: string; email: string; password: string }> = {}): Promise<TestUser> {
  counter += 1;
  const body = {
    name: overrides.name ?? `User ${counter}`,
    email: overrides.email ?? `user${counter}@example.com`,
    password: overrides.password ?? 'Password123',
  };
  const res = await request(app).post('/api/auth/register').send(body).expect(201);
  return { id: res.body.user.id, token: res.body.token, email: body.email };
}

/** Admins cannot self-register, so insert one directly then log in through the API. */
export async function createAdmin(): Promise<TestUser> {
  counter += 1;
  const email = `admin${counter}@example.com`;
  const hash = await bcrypt.hash('AdminPass123', 4);
  await db.query(`INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', $1, $2, 'admin')`, [email, hash]);
  const res = await request(app).post('/api/auth/login').send({ email, password: 'AdminPass123' }).expect(200);
  return { id: res.body.user.id, token: res.body.token, email };
}

export const auth = (user: TestUser) => ({ Authorization: `Bearer ${user.token}` });

let eventCounter = 0;

export function eventPayload(overrides: Record<string, unknown> = {}) {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: `Test Event ${eventCounter}`,
    venue: 'Test Arena',
    category: 'concert',
    eventDate: hoursFromNow(48),
    price: 100,
    seatsAvailable: 10,
    ...overrides,
  };
}

/** Creates an event through the admin API and returns it. */
export async function createEvent(admin: TestUser, overrides: Record<string, unknown> = {}) {
  const res = await request(app).post('/api/events').set(auth(admin)).send(eventPayload(overrides)).expect(201);
  return res.body.event as { id: string; code: string; price: number; seatsAvailable: number; eventDate: string };
}

/** Moves an event into the past (the API refuses to create past events). */
export async function makeEventStarted(eventId: string) {
  await db.query(`UPDATE events SET event_date = now() - interval '1 hour' WHERE id = $1`, [eventId]);
}

export async function seatsOf(eventId: string): Promise<number> {
  const { rows } = await db.query('SELECT seats_available FROM events WHERE id = $1', [eventId]);
  return rows[0].seats_available;
}
