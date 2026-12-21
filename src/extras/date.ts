/** Four-digit Gregorian civil dates. 00..99 must not inherit Date.UTC's 1900 offset. */
export function civilDay(value: string): number {
  const bad = () => new RangeError('Expected a real date from 0001-01-01 to 9999-12-31');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) throw bad();
  const [year, month, day] = value.split('-').map(Number);
  const at = new Date(0);
  at.setUTCFullYear(year, month - 1, day);
  if (at.toISOString().slice(0, 10) !== value) throw bad();
  return at.getTime() / 86400000;
}
export function checkBounds(min?: string, max?: string) {
  if (min !== undefined) civilDay(min);
  if (max !== undefined) civilDay(max);
  if (min !== undefined && max !== undefined && min > max)
    throw new RangeError('min must precede max');
}
