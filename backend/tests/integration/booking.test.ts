import request from 'supertest';
import { BookingService } from '../../src/services/bookingService';
import { app, auth, closeDb, createAdmin, createEvent, createUser, db, makeEventStarted, resetDb, seatsOf, TestUser } from '../helpers/testUtils';

let admin: TestUser;
let user: TestUser;

beforeEach(async () => {
  await resetDb();
  admin = await createAdmin();
  user = await createUser();
});
afterAll(closeDb);

const book = (eventId: string, body: unknown, as: TestUser = user) =>
  request(app).post(`/api/events/${eventId}/book`).set(auth(as)).send(body as object);

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the booking and reduces seats', async () => {
    const event = await createEvent(admin, { price: 99.99, seatsAvailable: 10 });
    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      unitPrice: 99.99,
      totalPrice: 299.97,
      status: 'confirmed',
      canCancel: true,
    });
    expect(res.body.booking.bookedAt).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('allows booking every remaining seat, after which the event is sold out', async () => {
    const event = await createEvent(admin, { seatsAvailable: 2 });
    await book(event.id, { tickets: 2 }).expect(201);
    expect(await seatsOf(event.id)).toBe(0);

    const res = await book(event.id, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SOLD_OUT');
  });

  it.each([[0], [-2], [1.5], ['3'], [null]])('rejects tickets=%p and leaves seats unchanged', async (tickets) => {
    const event = await createEvent(admin, { seatsAvailable: 5 });
    const res = await book(event.id, { tickets });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/tickets/i);
    expect(await seatsOf(event.id)).toBe(5);
  });

  it('rejects a missing tickets field', async () => {
    const event = await createEvent(admin);
    expect((await book(event.id, {})).status).toBe(400);
  });

  it('rejects more tickets than seats available, naming how many are left', async () => {
    const event = await createEvent(admin, { seatsAvailable: 3 });
    const res = await book(event.id, { tickets: 4 });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Only 3 seat(s) available, but 4 ticket(s) were requested');
    expect(await seatsOf(event.id)).toBe(3);
    const { rows } = await db.query('SELECT COUNT(*) FROM bookings');
    expect(rows[0].count).toBe('0');
  });

  it('refuses to book an event that has already started', async () => {
    const event = await createEvent(admin);
    await makeEventStarted(event.id);
    const res = await book(event.id, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
  });


  it('rejects more than 10 tickets in one booking and leaves seats unchanged', async () => {
    const event = await createEvent(admin, { seatsAvailable: 50 }); // plenty of seats, so the limit is the reason
    const res = await book(event.id, { tickets: 11 });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('You can book at most 10 tickets per booking');
    expect(await seatsOf(event.id)).toBe(50);
  });

  it('allows exactly 10 tickets', async () => {
    const event = await createEvent(admin, { seatsAvailable: 50 });
    await book(event.id, { tickets: 10 }).expect(201);
    expect(await seatsOf(event.id)).toBe(40);
  });

  it('the service enforces the limit too, not only the HTTP validation', async () => {
    const event = await createEvent(admin, { seatsAvailable: 50 });
    await expect(new BookingService(db).book(user.id, event.id, 11)).rejects.toThrow(
      'You can book at most 10 tickets per booking',
    );
  });

  it('404s for unknown events and 401s without a token', async () => {
    expect((await book('00000000-0000-4000-8000-000000000000', { tickets: 1 })).status).toBe(404);
    const event = await createEvent(admin);
    expect((await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it('keeps the old price on existing bookings when the event price changes later', async () => {
    const event = await createEvent(admin, { price: 100 });
    const booked = await book(event.id, { tickets: 2 });
    await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({ price: 500 }).expect(200);

    const mine = await request(app).get('/api/bookings/me').set(auth(user));
    expect(mine.body.bookings[0]).toMatchObject({ id: booked.body.booking.id, unitPrice: 100, totalPrice: 200 });
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEvent(admin, { seatsAvailable: 5 });
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(admin)).send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(55);
  });

  it('makes a sold-out event bookable again', async () => {
    const event = await createEvent(admin, { seatsAvailable: 1 });
    await book(event.id, { tickets: 1 }).expect(201);
    await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(admin)).send({ seats: 2 }).expect(200);
    await book(event.id, { tickets: 2 }).expect(201);
  });

  it.each([[0], [-5], [2.5], ['10'], [undefined]])('rejects seats=%p', async (seats) => {
    const event = await createEvent(admin, { seatsAvailable: 5 });
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(admin)).send({ seats });
    expect(res.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(5);
  });

  it('is admin only and 404s for unknown events', async () => {
    const event = await createEvent(admin);
    expect((await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(user)).send({ seats: 5 })).status).toBe(403);
    expect((await request(app).post('/api/events/00000000-0000-4000-8000-000000000000/add-seats').set(auth(admin)).send({ seats: 5 })).status).toBe(404);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only the caller\'s bookings, newest first, with event details', async () => {
    const other = await createUser();
    const e1 = await createEvent(admin, { name: 'First' });
    const e2 = await createEvent(admin, { name: 'Second' });
    await book(e1.id, { tickets: 1 }).expect(201);
    await book(e2.id, { tickets: 2 }).expect(201);
    await book(e1.id, { tickets: 1 }, other).expect(201);

    const res = await request(app).get('/api/bookings/me').set(auth(user));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.bookings.map((b: { event: { name: string } }) => b.event.name)).toEqual(['Second', 'First']);
    expect(res.body.bookings[0].event).toMatchObject({ venue: 'Test Arena', category: 'concert' });
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('flags canCancel=false for started events', async () => {
    const event = await createEvent(admin);
    await book(event.id, { tickets: 1 }).expect(201);
    await makeEventStarted(event.id);
    const res = await request(app).get('/api/bookings/me').set(auth(user));
    expect(res.body.bookings[0].canCancel).toBe(false);
  });
});
