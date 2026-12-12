import request from 'supertest';
import { app, auth, closeDb, createAdmin, createEvent, createUser, hoursFromNow, makeEventStarted, resetDb, TestUser } from '../helpers/testUtils';

let user: TestUser;

beforeEach(async () => {
  await resetDb();
  const admin = await createAdmin();
  user = await createUser();
  await createEvent(admin, { code: 'A1', name: 'Rock Night', venue: 'Phoenix Arena', category: 'concert', price: 500, eventDate: hoursFromNow(24) });
  await createEvent(admin, { code: 'B1', name: 'Tech Summit', venue: 'Trade Centre', category: 'conference', price: 3000, eventDate: hoursFromNow(24 * 10) });
  await createEvent(admin, { code: 'C1', name: 'Cup Final', venue: 'Phoenix Arena', category: 'sports', price: 150, eventDate: hoursFromNow(24 * 20) });
  const past = await createEvent(admin, { code: 'P1', name: 'Rock Reunion', category: 'concert' });
  await makeEventStarted(past.id);
});
afterAll(closeDb);

const search = async (query: Record<string, string>) => {
  const res = await request(app).get('/api/events/search').query(query).set(auth(user));
  return { status: res.status, names: (res.body.events ?? []).map((e: { name: string }) => e.name), body: res.body };
};

describe('GET /api/events/search', () => {
  it('returns all upcoming events with no filters (past events excluded)', async () => {
    expect((await search({})).names).toEqual(['Rock Night', 'Tech Summit', 'Cup Final']);
  });

  it('can include past events when asked', async () => {
    expect((await search({ includePast: 'true', name: 'rock' })).names).toEqual(['Rock Reunion', 'Rock Night']);
  });

  it('filters by name (case-insensitive, partial)', async () => {
    expect((await search({ name: 'SUMMIT' })).names).toEqual(['Tech Summit']);
  });

  it('filters by venue', async () => {
    expect((await search({ venue: 'phoenix' })).names).toEqual(['Rock Night', 'Cup Final']);
  });

  it('filters by category', async () => {
    expect((await search({ category: 'sports' })).names).toEqual(['Cup Final']);
  });

  it('filters by price range', async () => {
    expect((await search({ minPrice: '200', maxPrice: '1000' })).names).toEqual(['Rock Night']);
    expect((await search({ minPrice: '1000' })).names).toEqual(['Tech Summit']);
    expect((await search({ maxPrice: '150' })).names).toEqual(['Cup Final']);
  });

  it('filters by date range', async () => {
    const names = (await search({ from: hoursFromNow(24 * 5), to: hoursFromNow(24 * 15) })).names;
    expect(names).toEqual(['Tech Summit']);
  });

  it('free-text q matches name, venue or code', async () => {
    expect((await search({ q: 'trade' })).names).toEqual(['Tech Summit']);
    expect((await search({ q: 'c1' })).names).toEqual(['Cup Final']);
  });

  it('combines filters with AND', async () => {
    expect((await search({ venue: 'phoenix', category: 'sports' })).names).toEqual(['Cup Final']);
  });

  it('treats % and _ literally (no wildcard injection)', async () => {
    expect((await search({ name: '%' })).names).toEqual([]);
  });

  it('is safe against SQL injection attempts', async () => {
    const res = await search({ name: "'; DROP TABLE events; --" });
    expect(res.names).toEqual([]);
    expect((await search({})).names).toHaveLength(3);
  });

  it.each([
    [{ minPrice: '500', maxPrice: '100' }],
    [{ from: '2030-02-01', to: '2030-01-01' }],
    [{ category: 'party' }],
    [{ minPrice: 'abc' }],
  ])('rejects invalid filters %j with 400', async (query) => {
    expect((await search(query)).status).toBe(400);
  });
});
