const UNIQUE_VIOLATION = '23505';

/** True when a pg error is a unique-constraint violation (optionally on a given constraint/column). */
export function isUniqueViolation(error: unknown, constraintHint?: string): boolean {
  const e = error as { code?: string; constraint?: string };
  if (e?.code !== UNIQUE_VIOLATION) return false;
  return constraintHint ? (e.constraint ?? '').includes(constraintHint) : true;
}
