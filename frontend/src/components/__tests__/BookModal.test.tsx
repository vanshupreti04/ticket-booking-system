import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, ApiError } from '../../api/client';
import { TicketEvent } from '../../api/types';
import { ToastProvider } from '../../context/ToastContext';
import BookModal from '../BookModal';

const event: TicketEvent = {
  id: 'e1', code: 'X', name: 'Show', venue: 'Hall', category: 'theatre',
  eventDate: '2030-02-01T18:00:00Z', price: 100, seatsAvailable: 3,
};

const setup = () => {
  const onClose = vi.fn();
  const onBooked = vi.fn();
  render(<ToastProvider><BookModal event={event} onClose={onClose} onBooked={onBooked} /></ToastProvider>);
  return { onClose, onBooked };
};

afterEach(() => vi.restoreAllMocks());

describe('BookModal', () => {
  it('lets the user pick between 1 and the seats left, updating the total', async () => {
    setup();
    const more = screen.getByRole('button', { name: /more tickets/i });
    const fewer = screen.getByRole('button', { name: /fewer tickets/i });
    expect(fewer).toBeDisabled();
    await userEvent.click(more);
    await userEvent.click(more);
    expect(screen.getByLabelText('Ticket quantity')).toHaveTextContent('3');
    expect(more).toBeDisabled(); // capped at seats available
    expect(screen.getByTestId('total')).toHaveTextContent('300');
  });

  it('books the chosen quantity and closes', async () => {
    const book = vi.spyOn(api, 'book').mockResolvedValue({} as never);
    const { onClose, onBooked } = setup();
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(book).toHaveBeenCalledWith('e1', 2);
    expect(onBooked).toHaveBeenCalled();
  });

  it('shows the server error and stays open when booking fails', async () => {
    vi.spyOn(api, 'book').mockRejectedValue(new ApiError('This event is sold out', 409));
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This event is sold out');
    expect(onClose).not.toHaveBeenCalled();
  });
});
