import { FormEvent, useState } from 'react';
import { api, ApiError } from '../api/client';
import { CATEGORIES, EventCategory, TicketEvent } from '../api/types';
import { useToast } from '../context/ToastContext';
import { capitalize, fromLocalInput, toLocalInput } from '../utils/format';
import ErrorNote from './ErrorNote';
import Modal from './Modal';

interface Props { event?: TicketEvent; onClose: () => void; onSaved: () => void }

/** Create (no `event`) or edit (with `event`) form. Seats are set on create, then changed via "Add seats". */
export default function EventFormModal({ event, onClose, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: (event?.category ?? 'concert') as EventCategory,
    eventDate: event ? toLocalInput(event.eventDate) : '',
    price: event ? String(event.price) : '',
    seatsAvailable: '100',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const base = {
        code: form.code, name: form.name, venue: form.venue, category: form.category,
        eventDate: form.eventDate ? fromLocalInput(form.eventDate) : '',
        price: Number(form.price),
      };
      if (event) await api.updateEvent(event.id, base);
      else await api.createEvent({ ...base, seatsAvailable: Number(form.seatsAvailable) });
      toast(event ? 'Event updated' : 'Event created');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the event');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={event ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="f-code">Event code</label><input id="f-code" required className="field" value={form.code} onChange={set('code')} placeholder="CON-010" /></div>
        <div>
          <label className="label" htmlFor="f-cat">Category</label>
          <select id="f-cat" className="field" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{capitalize(c)}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2"><label className="label" htmlFor="f-name">Name</label><input id="f-name" required className="field" value={form.name} onChange={set('name')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="f-venue">Venue</label><input id="f-venue" required className="field" value={form.venue} onChange={set('venue')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="f-date">Date and time</label><input id="f-date" type="datetime-local" required className="field" value={form.eventDate} onChange={set('eventDate')} /></div>
        <div><label className="label" htmlFor="f-price">Ticket price (₹)</label><input id="f-price" type="number" min={0} step="0.01" required className="field" value={form.price} onChange={set('price')} /></div>
        {!event && (
          <div><label className="label" htmlFor="f-seats">Seats available</label><input id="f-seats" type="number" min={0} step={1} required className="field" value={form.seatsAvailable} onChange={set('seatsAvailable')} /></div>
        )}
        <div className="sm:col-span-2"><ErrorNote message={error} /></div>
        <div className="flex gap-3 sm:col-span-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? 'Saving…' : event ? 'Save changes' : 'Create event'}</button>
        </div>
      </form>
    </Modal>
  );
}
