import { TicketEvent } from '../api/types';
import { capitalize, formatDate, formatPrice, formatTime, hasStarted } from '../utils/format';

interface Props {
  event: TicketEvent;
  onBook: (event: TicketEvent) => void;
  /** Injectable clock keeps the "already started" state testable. */
  now?: number;
}

const CATEGORY_COLOR: Record<string, string> = {
  concert: 'bg-brand',
  conference: 'bg-ok',
  sports: 'bg-warn',
  theatre: 'bg-stamp',
  other: 'bg-ink-soft',
};

/** One event rendered as a ticket: details on the left, tear-off stub with price and Book button on the right. */
export default function TicketCard({ event, onBook, now }: Props) {
  const started = hasStarted(event.eventDate, now);
  const soldOut = event.seatsAvailable === 0;
  const fewLeft = !soldOut && event.seatsAvailable <= 10;
  const disabled = started || soldOut;
  const label = started ? 'Already started' : soldOut ? 'Sold out' : 'Book tickets';

  return (
    <article className="ticket" aria-label={event.name}>
      <div className={`h-2 w-full shrink-0 md:h-auto md:w-2 ${CATEGORY_COLOR[event.category]}`} aria-hidden />
      <div className="flex-1 p-5">
        <p className="text-sm font-semibold text-ink-soft">
          {capitalize(event.category)} <span className="text-ink-faint">· {event.code}</span>
        </p>
        <h3 className="mt-1 text-2xl font-extrabold leading-tight">{event.name}</h3>
        <p className="mt-2 text-ink-soft">{event.venue}</p>
        <p className="mt-4 text-lg font-bold">
          {formatDate(event.eventDate)} <span className="font-medium text-ink-soft">at {formatTime(event.eventDate)}</span>
        </p>
      </div>

      <div className="ticket-stub">
        <div>
          <p className="font-display text-3xl font-extrabold">{formatPrice(event.price)}</p>
          <p className="text-sm text-ink-soft">per ticket</p>
          <div className="mt-3 min-h-[2rem]">
            {started ? (
              <span className="stamp">STARTED</span>
            ) : soldOut ? (
              <span className="stamp">SOLD OUT</span>
            ) : (
              <p className={`text-sm font-semibold ${fewLeft ? 'text-warn' : 'text-ok'}`}>
                {fewLeft ? `Only ${event.seatsAvailable} left` : `${event.seatsAvailable} seats left`}
              </p>
            )}
          </div>
        </div>
        <button className="btn-primary w-full" disabled={disabled} onClick={() => onBook(event)}>
          {label}
        </button>
      </div>
    </article>
  );
}
