import { useRef, useEffect } from 'react';

/** Let the browser manage the top layer, the inert background and Tab containment. */
export function useModalDialog(open: boolean, revealTrigger = false) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    const doc = el.ownerDocument;
    const previous = doc.activeElement;
    el.showModal();
    return () => {
      const restore =
        el.contains(doc.activeElement) || (!el.isConnected && doc.activeElement === doc.body);
      if (el.open) el.close();
      if (!(previous instanceof HTMLElement) || !previous.isConnected) return;
      if (restore) previous.focus({ preventScroll: true });
      // A tour can bring a distant target into view, leaving the trigger off screen.
      if (revealTrigger && previous !== doc.body && doc.activeElement === previous) {
        const rect = previous.getBoundingClientRect();
        if (
          rect.top < 0 ||
          rect.left < 0 ||
          rect.bottom > window.innerHeight ||
          rect.right > window.innerWidth
        ) {
          previous.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      }
    };
  }, [open, revealTrigger]);
  return ref;
}
