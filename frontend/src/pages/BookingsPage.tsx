import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { Booking } from '../api/types';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorNote from '../components/ErrorNote';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatPrice } from '../utils/format';

export default function BookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load bookings');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl font-extrabold md:text-5xl">My bookings</h1>
      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-6 grid gap-5">
        {bookings?.map((b) => {
          const cancelled = b.status === 'cancelled';
          return (
            <article key={b.id} className={`ticket ${cancelled ? 'opacity-80' : ''}`} aria-label={`Booking for ${b.event.name}`}>
              <div className="flex-1 p-5">
                <p className="text-sm font-semibold text-ink-soft">{b.event.code} · booked {formatDateTime(b.bookedAt)}</p>
                <h2 className={`mt-1 text-2xl font-extrabold ${cancelled ? 'line-through decoration-stamp decoration-2' : ''}`}>{b.event.name}</h2>
                <p className="mt-1 text-ink-soft">{b.event.venue}</p>
                <p className="mt-3 font-bold">{formatDateTime(b.event.eventDate)}</p>
              </div>
              <div className="ticket-stub">
                <div>
                  <p className="text-sm text-ink-soft">{b.tickets} × {formatPrice(b.unitPrice)}</p>
                  <p className="font-display text-3xl font-extrabold">{formatPrice(b.totalPrice)}</p>
                  <div className="mt-3">
                    {cancelled ? <span className="stamp">VOID</span> : <span className="rounded-md bg-ok-tint px-2 py-1 text-sm font-bold text-ok">Confirmed</span>}
                  </div>
                </div>
                {b.canCancel && <button className="btn-ghost w-full !border-stamp !text-stamp" onClick={() => setCancelling(b)}>Cancel booking</button>}
              </div>
            </article>
          );
        })}
        {bookings?.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-bold">No bookings yet</p>
            <Link to="/" className="mt-2 inline-block font-bold text-brand underline">Browse events</Link>
          </div>
        )}
      </div>

      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${cancelling.tickets} ticket(s) for ${cancelling.event.name} will be released.`}
          confirmLabel="Yes, cancel"
          onClose={() => setCancelling(null)}
          onConfirm={async () => {
            await api.cancelBooking(cancelling.id);
            toast('Booking cancelled');
            await load();
          }}
        />
      )}
    </main>
  );
}
