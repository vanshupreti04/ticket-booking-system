import request from 'supertest';
import {
  app, auth, closeDb, createAdmin, createEvent, createUser, eventPayload, hoursFromNow, resetDb,
} from '../helpers/testUtils';

beforeEach(resetDb);
afterAll(closeDb);

describe('POST /api/events', () => {
  it('lets an admin create an event (code upper-cased, id generated)', async () => {
    const admin = await createAdmin();
    const res = await request(app).post('/api/events').set(auth(admin)).send(eventPayload({ code: 'rock-1' }));
    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({ code: 'ROCK-1', category: 'concert', price: 100, seatsAvailable: 10 });
    expect(res.body.event.id).toEqual(expect.any(String));
  });

  it('forbids normal users (403) and anonymous callers (401)', async () => {
    const user = await createUser();
    expect((await request(app).post('/api/events').set(auth(user)).send(eventPayload())).status).toBe(403);
    expect((await request(app).post('/api/events').send(eventPayload())).status).toBe(401);
  });

  it('rejects a duplicate event code with a clear 409 error', async () => {
    const admin = await createAdmin();
    await createEvent(admin, { code: 'DUP-1' });
    const res = await request(app).post('/api/events').set(auth(admin)).send(eventPayload({ code: 'dup-1' }));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    expect(res.body.error.message).toContain('DUP-1');
  });

  it('rejects events dated in the past', async () => {
    const admin = await createAdmin();
    const res = await request(app)
      .post('/api/events')
      .set(auth(admin))
      .send(eventPayload({ eventDate: hoursFromNow(-2) }));
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Event date must be in the future');
  });

  it.each([
    [{ price: -5 }, 'Price cannot be negative'],
    [{ seatsAvailable: -1 }, 'Seats available must be at least 0'],
    [{ category: 'party' }, 'Category must be one of: concert, conference, sports, theatre, other'],
    [{ name: '' }, 'Name is required'],
  ])('validates payload %j', async (override, message) => {
    const admin = await createAdmin();
    const res = await request(app).post('/api/events').set(auth(admin)).send(eventPayload(override));
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe(message);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const later = await createEvent(admin, { eventDate: hoursFromNow(100) });
    const sooner = await createEvent(admin, { eventDate: hoursFromNow(10) });
    const past = await createEvent(admin);
    const { makeEventStarted } = await import('../helpers/testUtils');
    await makeEventStarted(past.id);

    const res = await request(app).get('/api/events').set(auth(user));
    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { id: string }) => e.id)).toEqual([sooner.id, later.id]);
    expect(res.body.count).toBe(2);
  });
});

describe('GET /api/events/:id', () => {
  it('returns one event, 404 for unknown and malformed ids', async () => {
    const admin = await createAdmin();
    const event = await createEvent(admin);
    expect((await request(app).get(`/api/events/${event.id}`).set(auth(admin))).body.event.id).toBe(event.id);
    expect((await request(app).get('/api/events/00000000-0000-4000-8000-000000000000').set(auth(admin))).status).toBe(404);
    expect((await request(app).get('/api/events/not-a-uuid').set(auth(admin))).status).toBe(404);
  });
});

describe('PUT /api/events/:id', () => {
  it('updates only the provided fields', async () => {
    const admin = await createAdmin();
    const event = await createEvent(admin, { name: 'Old', venue: 'Keep' });
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({ name: 'New', price: 250.5 });
    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ name: 'New', venue: 'Keep', price: 250.5, seatsAvailable: 10 });
  });

  it('allows an event to keep its own code', async () => {
    const admin = await createAdmin();
    const event = await createEvent(admin, { code: 'KEEP-1' });
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({ code: 'keep-1', name: 'Renamed' });
    expect(res.status).toBe(200);
  });

  it('rejects changing the code to one used by another event', async () => {
    const admin = await createAdmin();
    await createEvent(admin, { code: 'TAKEN-1' });
    const other = await createEvent(admin, { code: 'FREE-1' });
    const res = await request(app).put(`/api/events/${other.id}`).set(auth(admin)).send({ code: 'TAKEN-1' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('returns 404 for a missing event, 400 for an empty body, 403 for non-admins', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const event = await createEvent(admin);
    expect((await request(app).put('/api/events/00000000-0000-4000-8000-000000000000').set(auth(admin)).send({ name: 'x' })).status).toBe(404);
    expect((await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({})).status).toBe(400);
    expect((await request(app).put(`/api/events/${event.id}`).set(auth(user)).send({ name: 'x' })).status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes an event with no confirmed bookings', async () => {
    const admin = await createAdmin();
    const event = await createEvent(admin);
    expect((await request(app).delete(`/api/events/${event.id}`).set(auth(admin))).status).toBe(204);
    expect((await request(app).get(`/api/events/${event.id}`).set(auth(admin))).status).toBe(404);
  });

  it('refuses to delete an event that still has confirmed bookings', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const event = await createEvent(admin);
    await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 2 }).expect(201);

    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(admin));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
  });

  it('deletes once every booking has been cancelled', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const event = await createEvent(admin);
    const booked = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 1 }).expect(201);
    await request(app).post(`/api/bookings/${booked.body.booking.id}/cancel`).set(auth(user)).expect(200);
    expect((await request(app).delete(`/api/events/${event.id}`).set(auth(admin))).status).toBe(204);
  });

  it('404s for a missing event and 403s for non-admins', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const event = await createEvent(admin);
    expect((await request(app).delete('/api/events/00000000-0000-4000-8000-000000000000').set(auth(admin))).status).toBe(404);
    expect((await request(app).delete(`/api/events/${event.id}`).set(auth(user))).status).toBe(403);
  });
});
