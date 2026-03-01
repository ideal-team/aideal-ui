import * as React from 'react';

type Control = HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement | HTMLFieldSetElement;

export const useClientLayoutEffect =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

// Native reset restores DOM defaults without dispatching a change event.
// Wait for the default action and for other listeners to have their veto.
export function useFieldRef<E extends Control>(
  forwarded: React.ForwardedRef<E>,
  restore: (node: E) => void,
) {
  const ref = React.useRef<E>(null);
  React.useImperativeHandle(forwarded, () => ref.current!, []);
  const latest = React.useRef(restore);
  useClientLayoutEffect(() => {
    latest.current = restore;
  });
  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const root = node.getRootNode();
    const handle = (event: Event) => {
      if (!node.form || event.target !== node.form) return;
      queueMicrotask(() => {
        if (ref.current === node && !event.defaultPrevented) latest.current(node);
      });
    };
    root.addEventListener('reset', handle, true);
    return () => root.removeEventListener('reset', handle, true);
  }, []);
  return ref;
}
