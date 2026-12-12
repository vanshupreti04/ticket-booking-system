/**
 * Money helpers. All arithmetic is done in integer cents to avoid
 * floating-point errors such as 0.1 * 3 = 0.30000000000000004.
 */
export const toCents = (amount: number): number => Math.round(amount * 100);
export const fromCents = (cents: number): number => cents / 100;

/** Total for `tickets` tickets at `unitPrice`, rounded to 2 decimals. */
export function calculateTotal(unitPrice: number, tickets: number): number {
  return fromCents(toCents(unitPrice) * tickets);
}

/** True if the amount has at most two decimal places. */
export function hasAtMostTwoDecimals(amount: number): boolean {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
}
