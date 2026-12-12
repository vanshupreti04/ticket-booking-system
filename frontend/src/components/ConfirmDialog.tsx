import { useState } from 'react';
import ErrorNote from './ErrorNote';
import Modal from './Modal';

interface Props {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Destructive-action confirmation that surfaces API errors inline. */
export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p className="mb-4 text-ink-soft">{message}</p>
      <ErrorNote message={error} />
      <div className="mt-4 flex gap-3">
        <button className="btn-ghost flex-1" onClick={onClose}>Keep it</button>
        <button className="btn-danger flex-1" onClick={run} disabled={busy}>{busy ? 'Working…' : confirmLabel}</button>
      </div>
    </Modal>
  );
}
