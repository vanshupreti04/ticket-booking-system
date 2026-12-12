import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TicketEvent } from '../../api/types';
import TicketCard from '../TicketCard';

const NOW = Date.parse('2030-01-01T12:00:00Z');
const base: TicketEvent = {
  id: '1', code: 'CON-1', name: 'Rock Night', venue: 'Arena', category: 'concert',
  eventDate: '2030-02-01T18:00:00Z', price: 500, seatsAvailable: 25,
};

describe('TicketCard', () => {
  it('enables the Book button for an upcoming event with seats and calls onBook', async () => {
    const onBook = vi.fn();
    render(<TicketCard event={base} onBook={onBook} now={NOW} />);
    const button = screen.getByRole('button', { name: /book tickets/i });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onBook).toHaveBeenCalledWith(base);
    expect(screen.getByText('25 seats left')).toBeInTheDocument();
  });

  it('disables the button and shows SOLD OUT when no seats remain', () => {
    render(<TicketCard event={{ ...base, seatsAvailable: 0 }} onBook={vi.fn()} now={NOW} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.getByText('SOLD OUT')).toBeInTheDocument();
  });

  it('disables the button once the event has started', () => {
    render(<TicketCard event={{ ...base, eventDate: '2029-12-31T10:00:00Z' }} onBook={vi.fn()} now={NOW} />);
    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });

  it('warns when only a few seats are left', () => {
    render(<TicketCard event={{ ...base, seatsAvailable: 3 }} onBook={vi.fn()} now={NOW} />);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });
});
