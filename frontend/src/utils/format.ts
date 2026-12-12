const inrWhole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrCents = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });

/** Whole rupees print without decimals (₹550); fractional amounts keep two (₹99.50). */
export const formatPrice = (n: number) => (n === 0 ? 'Free' : Number.isInteger(n) ? inrWhole.format(n) : inrCents.format(n));

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;

/** True once an event's start time has passed. */
export const hasStarted = (iso: string, now: number = Date.now()) => new Date(iso).getTime() <= now;

/** ISO string -> value for <input type="datetime-local"> (local time, no seconds). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const fromLocalInput = (value: string) => new Date(value).toISOString();

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
