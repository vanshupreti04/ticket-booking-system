import request from 'supertest';
import { app, auth, closeDb, createAdmin, createEvent, createUser, db, resetDb, seatsOf } from '../helpers/testUtils';

beforeEach(resetDb);
afterAll(closeDb);

describe('concurrency safety', () => {
  it('never oversells: 8 simultaneous single-ticket bookings for 3 seats yield exactly 3 successes', async () => {
    const admin = await createAdmin();
    const event = await createEvent(admin, { seatsAvailable: 3 });
    const users = await Promise.all(Array.from({ length: 8 }, () => createUser()));

    const results = await Promise.all(
      users.map((u) => request(app).post(`/api/events/${event.id}/book`).set(auth(u)).send({ tickets: 1 })),
    );

    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status !== 201).every((r) => [400, 409].includes(r.status))).toBe(true);
    expect(await seatsOf(event.id)).toBe(0);
    const { rows } = await db.query(`SELECT COALESCE(SUM(tickets), 0)::int AS sold FROM bookings WHERE status = 'confirmed'`);
    expect(rows[0].sold).toBe(3);
  });

  it('double-clicking Cancel returns the seats exactly once', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const event = await createEvent(admin, { seatsAvailable: 5 });
    const booked = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 2 }).expect(201);

    const results = await Promise.all([1, 2, 3].map(() =>
      request(app).post(`/api/bookings/${booked.body.booking.id}/cancel`).set(auth(user)),
    ));

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await seatsOf(event.id)).toBe(5);
  });
});
