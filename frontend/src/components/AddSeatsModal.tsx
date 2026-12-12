import { FormEvent, useState } from 'react';
import { api, ApiError } from '../api/client';
import { TicketEvent } from '../api/types';
import { useToast } from '../context/ToastContext';
import ErrorNote from './ErrorNote';
import Modal from './Modal';

interface Props { event: TicketEvent; onClose: () => void; onSaved: () => void }

export default function AddSeatsModal({ event, onClose, onSaved }: Props) {
  const toast = useToast();
  const [seats, setSeats] = useState('10');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await api.addSeats(event.id, Number(seats));
      toast(`Added ${seats} seats. ${updated.seatsAvailable} now available.`);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="mb-4 text-sm text-ink-soft">{event.name} currently has <b>{event.seatsAvailable}</b> seats available.</p>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="seats">Seats to add</label><input id="seats" type="number" min={1} step={1} required className="field" value={seats} onChange={(e) => setSeats(e.target.value)} /></div>
        <ErrorNote message={error} />
        <div className="flex gap-3">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? 'Adding…' : 'Add seats'}</button>
        </div>
      </form>
    </Modal>
  );
}
