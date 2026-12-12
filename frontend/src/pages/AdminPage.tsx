import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { TicketEvent } from '../api/types';
import AddSeatsModal from '../components/AddSeatsModal';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorNote from '../components/ErrorNote';
import EventFormModal from '../components/EventFormModal';
import { useToast } from '../context/ToastContext';
import { capitalize, formatDateTime, formatPrice, hasStarted } from '../utils/format';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: TicketEvent }
  | { kind: 'seats'; event: TicketEvent }
  | { kind: 'delete'; event: TicketEvent }
  | null;

/** Admin console: add, edit and delete events, and add seats. */
export default function AdminPage() {
  const toast = useToast();
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await api.searchEvents({ includePast: true }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load events');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold md:text-5xl">Manage events</h1>
          <p className="mt-2 text-ink-soft">Includes past events. Events with confirmed bookings cannot be deleted.</p>
        </div>
        <button className="btn-primary" onClick={() => setDialog({ kind: 'create' })}>+ New event</button>
      </div>
      <div className="mt-4"><ErrorNote message={error} /></div>

      <div className="mt-6 overflow-x-auto rounded-2xl bg-card shadow-[0_1px_0_#D5DBE8]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-ink-soft">
            <tr><th className="p-3">Event</th><th className="p-3">When</th><th className="p-3">Price</th><th className="p-3">Seats</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {events?.map((e) => (
              <tr key={e.id} className="border-b border-line last:border-0">
                <td className="p-3">
                  <p className="font-bold">{e.name}</p>
                  <p className="text-ink-soft">{e.code} · {capitalize(e.category)} · {e.venue}</p>
                </td>
                <td className="p-3">
                  {formatDateTime(e.eventDate)}
                  {hasStarted(e.eventDate) && <span className="ml-2 rounded bg-paper px-1.5 py-0.5 text-xs font-bold text-ink-soft">Past</span>}
                </td>
                <td className="p-3">{formatPrice(e.price)}</td>
                <td className="p-3">{e.seatsAvailable === 0 ? <span className="font-bold text-stamp">Sold out</span> : e.seatsAvailable}</td>
                <td className="p-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button className="btn-ghost !px-3 !py-1.5" onClick={() => setDialog({ kind: 'seats', event: e })} aria-label={`Add seats to ${e.name}`}>Add seats</button>
                    <button className="btn-ghost !px-3 !py-1.5" onClick={() => setDialog({ kind: 'edit', event: e })} aria-label={`Edit ${e.name}`}>Edit</button>
                    <button className="btn-ghost !border-stamp !px-3 !py-1.5 !text-stamp" onClick={() => setDialog({ kind: 'delete', event: e })} aria-label={`Delete ${e.name}`}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {events?.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-ink-soft">No events yet. Create the first one.</td></tr>}
          </tbody>
        </table>
      </div>

      {dialog?.kind === 'create' && <EventFormModal onClose={() => setDialog(null)} onSaved={load} />}
      {dialog?.kind === 'edit' && <EventFormModal event={dialog.event} onClose={() => setDialog(null)} onSaved={load} />}
      {dialog?.kind === 'seats' && <AddSeatsModal event={dialog.event} onClose={() => setDialog(null)} onSaved={load} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete this event?"
          message={`"${dialog.event.name}" will be removed permanently.`}
          confirmLabel="Delete event"
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await api.deleteEvent(dialog.event.id);
            toast('Event deleted');
            await load();
          }}
        />
      )}
    </main>
  );
}
