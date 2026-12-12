import { api, ApiError, toQuery, tokenStore } from '../client';

describe('toQuery', () => {
  it('skips empty values and encodes the rest', () => {
    expect(toQuery({ q: 'rock n roll', category: '', minPrice: '10', includePast: false })).toBe('?q=rock+n+roll&minPrice=10');
    expect(toQuery({})).toBe('');
  });
});

describe('api client', () => {
  afterEach(() => { vi.restoreAllMocks(); tokenStore.clear(); });

  it('sends the bearer token and unwraps responses', async () => {
    tokenStore.set('abc');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ events: [{ id: '1' }], count: 1 }), { status: 200 }),
    );
    const events = await api.searchEvents({ q: 'x' });
    expect(events).toEqual([{ id: '1' }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/search?q=x');
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer abc' });
  });

  it('turns API error payloads into ApiError with the server message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'SOLD_OUT', message: 'This event is sold out' } }), { status: 409 }),
    );
    await expect(api.book('e1', 1)).rejects.toMatchObject({ message: 'This event is sold out', status: 409, code: 'SOLD_OUT' });
  });

  it('reports network failures clearly', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    await expect(api.myBookings()).rejects.toBeInstanceOf(ApiError);
    await expect(api.myBookings()).rejects.toThrow('Cannot reach the server');
  });

  it('handles 204 No Content', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api.deleteEvent('e1')).resolves.toBeUndefined();
  });
});
