import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { EventFilters, TicketEvent } from '../api/types';
import BookModal from '../components/BookModal';
import ErrorNote from '../components/ErrorNote';
import SearchFilters from '../components/SearchFilters';
import TicketCard from '../components/TicketCard';

/** Dashboard: upcoming events, debounced search/filtering, and the booking flow. */
export default function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>({});
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<TicketEvent | null>(null);

  const load = useCallback(async (f: EventFilters) => {
    try {
      setEvents(await api.searchEvents(f));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load events');
    }
  }, []);

  // Debounce so typing does not fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => load(filters), 300);
    return () => clearTimeout(t);
  }, [filters, load]);

  const filtering = Object.values(filters).some(Boolean);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-4xl font-extrabold md:text-5xl">What is on</h1>
      <p className="mb-6 mt-2 text-ink-soft">
        {events ? `${events.length} upcoming event${events.length === 1 ? '' : 's'}${filtering ? ' match your filters' : ''}` : 'Loading events…'}
      </p>

      <SearchFilters value={filters} onChange={setFilters} />
      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-6 grid gap-5" aria-busy={events === null}>
        {events?.map((e) => <TicketCard key={e.id} event={e} onBook={setBooking} />)}
        {events?.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-bold">No events found</p>
            <p className="mt-1 text-ink-soft">{filtering ? 'Try loosening your filters.' : 'Check back soon.'}</p>
          </div>
        )}
      </div>

      {booking && <BookModal event={booking} onClose={() => setBooking(null)} onBooked={() => load(filters)} />}
    </main>
  );
}
