/** Accept only explicit classes and conditional omissions. No value coercion. */
export function cx(...parts: Array<string | null | undefined | false>): string {
  return parts.filter((s): s is string => typeof s === 'string' && !!s.trim()).join(' ');
}
