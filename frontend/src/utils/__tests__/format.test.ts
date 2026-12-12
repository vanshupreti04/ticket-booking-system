import { formatPrice, fromLocalInput, hasStarted, toLocalInput } from '../format';

describe('format utils', () => {
  it('formats prices in INR and shows Free for 0', () => {
    expect(formatPrice(1499)).toContain('1,499');
    expect(formatPrice(0)).toBe('Free');
    expect(formatPrice(550)).not.toContain('.');
    expect(formatPrice(99.5)).toContain('99.50');
  });

  it('detects whether an event has started', () => {
    const now = Date.parse('2030-01-01T12:00:00Z');
    expect(hasStarted('2030-01-01T11:59:00Z', now)).toBe(true);
    expect(hasStarted('2030-01-01T12:00:00Z', now)).toBe(true);
    expect(hasStarted('2030-01-01T12:01:00Z', now)).toBe(false);
  });

  it('round-trips datetime-local values', () => {
    const iso = '2030-06-15T10:30:00.000Z';
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso);
  });
});
