import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import { Booking, TicketEvent } from '../../api/types';
import * as authModule from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import AdminPage from '../AdminPage';
import AuthPage from '../AuthPage';
import BookingsPage from '../BookingsPage';
import EventsPage from '../EventsPage';

const future = new Date(Date.now() + 5 * 86_400_000).toISOString();
const ev = (o: Partial<TicketEvent> = {}): TicketEvent => ({
  id: 'e1', code: 'CON-1', name: 'Rock Night', venue: 'Arena', category: 'concert',
  eventDate: future, price: 500, seatsAvailable: 20, ...o,
});
const booking = (o: Partial<Booking> = {}): Booking => ({
  id: 'b1', eventId: 'e1', tickets: 2, unitPrice: 500, totalPrice: 1000, status: 'confirmed',
  bookedAt: new Date().toISOString(), cancelledAt: null, canCancel: true,
  event: { code: 'CON-1', name: 'Rock Night', venue: 'Arena', category: 'concert', eventDate: future }, ...o,
});
const wrap = (ui: React.ReactElement) => render(<MemoryRouter><ToastProvider>{ui}</ToastProvider></MemoryRouter>);

afterEach(() => vi.restoreAllMocks());

describe('EventsPage', () => {
  it('lists events and re-queries the API (debounced) when searching', async () => {
    const search = vi.spyOn(api, 'searchEvents').mockResolvedValue([ev(), ev({ id: 'e2', name: 'Tech Summit', seatsAvailable: 0 })]);
    wrap(<EventsPage />);
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('2 upcoming events')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/search by name/i), 'arena');
    await waitFor(() => expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'arena' })));
  });

  it('shows an empty state when nothing matches', async () => {
    vi.spyOn(api, 'searchEvents').mockResolvedValueOnce([]);
    wrap(<EventsPage />);
    expect(await screen.findByText('No events found')).toBeInTheDocument();
  });

  it('opens the booking modal from a card', async () => {
    vi.spyOn(api, 'searchEvents').mockResolvedValue([ev()]);
    wrap(<EventsPage />);
    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }));
    expect(await screen.findByRole('dialog', { name: /book tickets/i })).toBeInTheDocument();
  });

  it('shows a load error', async () => {
    vi.spyOn(api, 'searchEvents').mockRejectedValue(new ApiError('Cannot reach the server', 0));
    wrap(<EventsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });
});

describe('BookingsPage', () => {
  it('offers Cancel only on cancellable bookings and stamps cancelled ones VOID', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue([
      booking(),
      booking({ id: 'b2', status: 'cancelled', canCancel: false, event: { ...booking().event, name: 'Old Show' } }),
      booking({ id: 'b3', canCancel: false, event: { ...booking().event, name: 'Started Show' } }),
    ]);
    wrap(<BookingsPage />);
    await screen.findByText('Old Show');
    expect(screen.getAllByRole('button', { name: /cancel booking/i })).toHaveLength(1);
    expect(screen.getByText('VOID')).toBeInTheDocument();
  });

  it('cancels after confirmation and reloads', async () => {
    const list = vi.spyOn(api, 'myBookings').mockResolvedValue([booking()]);
    const cancel = vi.spyOn(api, 'cancelBooking').mockResolvedValue(booking({ status: 'cancelled', canCancel: false }));
    wrap(<BookingsPage />);
    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /yes, cancel/i }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith('b1'));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it('shows the empty state', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue([]);
    wrap(<BookingsPage />);
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
  });
});

describe('AdminPage', () => {
  it('lists events including past ones, and deletes after confirmation', async () => {
    const search = vi.spyOn(api, 'searchEvents').mockResolvedValue([ev(), ev({ id: 'e2', name: 'Old Gig', eventDate: '2020-01-01T10:00:00Z' })]);
    const del = vi.spyOn(api, 'deleteEvent').mockResolvedValue(undefined);
    wrap(<AdminPage />);
    await screen.findByText('Old Gig');
    expect(search).toHaveBeenCalledWith({ includePast: true });
    expect(screen.getByText('Past')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete Rock Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /delete event/i }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('e1'));
  });

  it('surfaces the API error (e.g. event has bookings) inside the delete dialog', async () => {
    vi.spyOn(api, 'searchEvents').mockResolvedValue([ev()]);
    vi.spyOn(api, 'deleteEvent').mockRejectedValue(new ApiError('Cannot delete an event with 1 confirmed booking(s).', 409));
    wrap(<AdminPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /delete event/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot delete');
  });

  it('creates an event from the form', async () => {
    vi.spyOn(api, 'searchEvents').mockResolvedValue([]);
    const create = vi.spyOn(api, 'createEvent').mockResolvedValue(ev());
    wrap(<AdminPage />);
    await userEvent.click(await screen.findByRole('button', { name: /new event/i }));
    await userEvent.type(screen.getByLabelText('Event code'), 'NEW-1');
    await userEvent.type(screen.getByLabelText('Name'), 'Fresh Show');
    await userEvent.type(screen.getByLabelText('Venue'), 'Hall');
    await userEvent.type(screen.getByLabelText('Date and time'), '2031-05-01T19:30');
    await userEvent.type(screen.getByLabelText(/ticket price/i), '250');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));
    await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({ code: 'NEW-1', name: 'Fresh Show', price: 250, seatsAvailable: 100 })));
  });

  it('adds seats to an event', async () => {
    vi.spyOn(api, 'searchEvents').mockResolvedValue([ev()]);
    const add = vi.spyOn(api, 'addSeats').mockResolvedValue(ev({ seatsAvailable: 70 }));
    wrap(<AdminPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));
    const input = screen.getByLabelText('Seats to add');
    await userEvent.clear(input);
    await userEvent.type(input, '50');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^add seats$/i }));
    await waitFor(() => expect(add).toHaveBeenCalledWith('e1', 50));
  });
});

describe('AuthPage', () => {
  const mockAuth = (login = vi.fn(), register = vi.fn()) => {
    vi.spyOn(authModule, 'useAuth').mockReturnValue({ user: null, loading: false, login, register, logout: vi.fn() });
    return { login, register };
  };

  it('logs in with the entered credentials', async () => {
    const { login } = mockAuth();
    wrap(<AuthPage mode="login" />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(login).toHaveBeenCalledWith('a@b.com', 'Password123'));
  });

  it('shows the server error on a failed login', async () => {
    mockAuth(vi.fn().mockRejectedValue(new ApiError('Invalid email or password', 401)));
    wrap(<AuthPage mode="login" />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrongwrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('registers with name, email and password', async () => {
    const { register } = mockAuth();
    wrap(<AuthPage mode="register" />);
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(register).toHaveBeenCalledWith('Asha', 'asha@b.com', 'Password123'));
  });
});
