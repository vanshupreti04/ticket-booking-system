import request from 'supertest';
import { app, auth, closeDb, createAdmin, createEvent, createUser, makeEventStarted, resetDb, seatsOf, TestUser } from '../helpers/testUtils';

let admin: TestUser;
let user: TestUser;
let event: { id: string };
let bookingId: string;

beforeEach(async () => {
  await resetDb();
  admin = await createAdmin();
  user = await createUser();
  event = await createEvent(admin, { seatsAvailable: 10 });
  const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 4 }).expect(201);
  bookingId = res.body.booking.id;
});
afterAll(closeDb);

const cancel = (id: string, as: TestUser = user) => request(app).post(`/api/bookings/${id}/cancel`).set(auth(as));

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking and returns its tickets to the seats available', async () => {
    expect(await seatsOf(event.id)).toBe(6);
    const res = await cancel(bookingId);
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: bookingId, status: 'cancelled', canCancel: false });
    expect(res.body.booking.cancelledAt).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot be cancelled twice, and seats are only returned once', async () => {
    await cancel(bookingId).expect(200);
    const second = await cancel(bookingId);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('only the owner may cancel (other users and admins get 403)', async () => {
    const stranger = await createUser();
    expect((await cancel(bookingId, stranger)).status).toBe(403);
    expect((await cancel(bookingId, admin)).status).toBe(403);
    expect(await seatsOf(event.id)).toBe(6);
  });

  it('cannot cancel once the event has started', async () => {
    await makeEventStarted(event.id);
    const res = await cancel(bookingId);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(6);
  });

  it('404s for unknown and malformed booking ids, 401s without a token', async () => {
    expect((await cancel('00000000-0000-4000-8000-000000000000')).status).toBe(404);
    expect((await cancel('nope')).status).toBe(404);
    expect((await request(app).post(`/api/bookings/${bookingId}/cancel`)).status).toBe(401);
  });

  it('lets the freed seats be booked by someone else', async () => {
    const tight = await createEvent(admin, { seatsAvailable: 2 });
    const mine = await request(app).post(`/api/events/${tight.id}/book`).set(auth(user)).send({ tickets: 2 }).expect(201);
    const other = await createUser();
    await request(app).post(`/api/events/${tight.id}/book`).set(auth(other)).send({ tickets: 1 }).expect(409);
    await cancel(mine.body.booking.id).expect(200);
    await request(app).post(`/api/events/${tight.id}/book`).set(auth(other)).send({ tickets: 2 }).expect(201);
  });
});
