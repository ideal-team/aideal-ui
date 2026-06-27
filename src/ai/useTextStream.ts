import { useCallback, useEffect, useRef, useState } from 'react';

export type TextProducer = (
  input: string,
  signal: AbortSignal,
  append: (delta: string) => void,
) => Promise<void>;
export interface TextStreamState {
  requestId: number;
  text: string;
  status: 'idle' | 'running' | 'success' | 'error' | 'cancelled';
}

/** One active task per hook. A new run supersedes the last. Producers own resource cleanup. */
export function useTextStream(produce: TextProducer) {
  const active = useRef<AbortController | undefined>(undefined);
  const sequence = useRef(0);
  const [state, setState] = useState<TextStreamState>({ requestId: 0, text: '', status: 'idle' });
  const stop = useCallback(() => {
    const previous = active.current;
    active.current = undefined;
    previous?.abort();
  }, []);
  useEffect(() => stop, [stop]);
  const cancel = useCallback(() => {
    if (!active.current) return;
    setState((prev) => ({ ...prev, status: 'cancelled' }));
    stop();
  }, [stop]);
  const start = useCallback(
    async (input: string) => {
      const previous = active.current;
      const controller = new AbortController();
      active.current = controller;
      const requestId = ++sequence.current;
      setState({ requestId, text: '', status: 'running' });
      previous?.abort();
      const current = () => active.current === controller;
      if (!current()) return;
      function append(delta: string) {
        if (!current() || !delta) return;
        setState((prev) =>
          prev.requestId === requestId ? { ...prev, text: prev.text + delta } : prev,
        );
      }
      try {
        await produce(input, controller.signal, append);
        if (current()) setState((prev) => ({ ...prev, status: 'success' }));
      } catch {
        if (current()) setState((prev) => ({ ...prev, status: 'error' }));
      } finally {
        if (current()) active.current = undefined;
      }
    },
    [produce],
  );
  return { ...state, start, cancel };
}
