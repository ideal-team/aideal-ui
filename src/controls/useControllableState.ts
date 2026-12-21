import { useCallback, useRef, useState } from 'react';

export interface ControllableStateOptions<T> {
  /** Omit this option (or pass undefined) to let the component own the value. */
  value?: T;
  /** Captured once. Replace the component key to establish a new baseline. */
  defaultValue: T;
  /** User intent only. Neither a render nor a reset is an intent. */
  onChange?: (next: T, previous: T) => void;
}

/** Use immutable values. undefined is reserved for the uncontrolled mode. */
export function useControllableState<T extends {} | null>({
  value,
  defaultValue,
  onChange,
}: ControllableStateOptions<T>) {
  const initial = useRef(defaultValue);
  const pending = useRef(defaultValue);
  const [local, setLocal] = useState(() => defaultValue);

  const request = useCallback(
    (next: T) => {
      const previous = value === undefined ? pending.current : value;
      if (Object.is(previous, next)) return;
      if (value === undefined) {
        pending.current = next;
        // A function-valued option must not be invoked as a React updater.
        setLocal(() => next);
      }
      onChange?.(next, previous);
    },
    [onChange, value],
  );

  const reset = useCallback(() => {
    if (value !== undefined) return;
    pending.current = initial.current;
    setLocal(() => initial.current);
  }, [value]);

  return [value === undefined ? local : value, request, reset] as const;
}
