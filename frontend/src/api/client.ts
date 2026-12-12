import { Booking, EventFilters, EventInput, TicketEvent, User } from './types';

const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`;
const TOKEN_KEY = 'stubbed.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error carrying the API's message and HTTP status. */
export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

let onUnauthorized: () => void = () => {};
/** AuthContext registers a callback so an expired token logs the user out everywhere. */
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // A 401 on a protected call means the token is missing/expired; login errors are shown inline instead.
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(data?.error?.message ?? 'Something went wrong', res.status, data?.error?.code);
  }
  return data as T;
}

export function toQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== false) params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : '';
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body }),
  me: () => request<{ user: User }>('/auth/me'),

  searchEvents: (filters: EventFilters = {}) =>
    request<{ events: TicketEvent[]; count: number }>(`/events/search${toQuery(filters)}`).then((r) => r.events),
  createEvent: (body: EventInput) => request<{ event: TicketEvent }>('/events', { method: 'POST', body }).then((r) => r.event),
  updateEvent: (id: string, body: Partial<EventInput>) =>
    request<{ event: TicketEvent }>(`/events/${id}`, { method: 'PUT', body }).then((r) => r.event),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    request<{ event: TicketEvent }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }).then((r) => r.event),

  book: (eventId: string, tickets: number) =>
    request<{ booking: Booking }>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }).then((r) => r.booking),
  myBookings: () => request<{ bookings: Booking[] }>('/bookings/me').then((r) => r.bookings),
  cancelBooking: (id: string) =>
    request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }).then((r) => r.booking),
};
