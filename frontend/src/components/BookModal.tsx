import { useState } from 'react';
import { api, ApiError } from '../api/client';
import { TicketEvent } from '../api/types';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatPrice } from '../utils/format';
import ErrorNote from './ErrorNote';
import Modal from './Modal';

interface Props {
  event: TicketEvent;
  onClose: () => void;
  onBooked: () => void;
}

/** Lets the user choose how many tickets (1..seats left) and shows the live total. */
export default function BookModal({ event, onClose, onBooked }: Props) {
  const toast = useToast();
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const max = event.seatsAvailable;
  const total = Math.round(event.price * 100) * tickets / 100;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.book(event.id, tickets);
      toast(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}`);
      onBooked();
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Booking failed');
      onBooked(); // refresh: seats may have changed under us
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <p className="font-bold">{event.name}</p>
      <p className="text-sm text-ink-soft">{event.venue} · {formatDateTime(event.eventDate)}</p>

      <div className="my-6 flex items-center justify-between rounded-xl bg-paper p-4">
        <span className="font-semibold">Tickets</span>
        <div className="flex items-center gap-3">
          <button className="btn-ghost !h-10 !w-10 !p-0" aria-label="Fewer tickets" disabled={tickets <= 1 || busy} onClick={() => setTickets((t) => t - 1)}>−</button>
          <output aria-label="Ticket quantity" className="w-8 text-center font-display text-2xl font-extrabold">{tickets}</output>
          <button className="btn-ghost !h-10 !w-10 !p-0" aria-label="More tickets" disabled={tickets >= max || busy} onClick={() => setTickets((t) => t + 1)}>+</button>
        </div>
      </div>

      <dl className="mb-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-ink-soft">Price per ticket</dt><dd>{formatPrice(event.price)}</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd data-testid="total">{formatPrice(total)}</dd></div>
      </dl>

      <ErrorNote message={error} />
      <div className="mt-4 flex gap-3">
        <button className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
        <button className="btn-primary flex-1" onClick={confirm} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
      </div>
    </Modal>
  );
}
