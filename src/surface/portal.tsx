import React, { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { tokenStyle, useConfig } from '../theme';
const useCommittedEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export function useEvent<A extends unknown[], R>(fn: (...args: A) => R) {
  const ref = useRef(fn);
  useCommittedEffect(() => {
    ref.current = fn;
  }, [fn]);
  return useCallback((...args: A) => ref.current(...args), []);
}
export function useClickOutside(
  refs: ReadonlyArray<React.RefObject<HTMLElement | null>>,
  onOutside: (e: PointerEvent) => void,
  active = true,
) {
  const handle = useEvent((e: PointerEvent) => {
    const path = e.composedPath();
    if (refs.some((r) => r.current && path.includes(r.current))) return;
    onOutside(e);
  });
  useEffect(() => {
    if (!active) return;
    document.addEventListener('pointerdown', handle, true);
    return () => document.removeEventListener('pointerdown', handle, true);
  }, [active, handle]);
}
export function useResizeObserver<T extends Element>(onResize: (rect: DOMRectReadOnly) => void) {
  const [target, ref] = useState<T | null>(null);
  const update = useEvent(onResize);
  useEffect(() => {
    if (!target || !globalThis.ResizeObserver) return;
    const observer = new globalThis.ResizeObserver((entries) => {
      for (const entry of entries) if (entry.target === target) update(entry.contentRect);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [target, update]);
  return ref;
}
export interface PortalProps {
  children: React.ReactNode;
  container?: Element | null;
  open?: boolean;
}
export function Portal({ children, container, open = true }: PortalProps) {
  const config = useConfig();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  if (!ready || !open || container === null) return null;
  return createPortal(
    <div
      className="ai-portal"
      dir={config.direction}
      lang={config.locale}
      data-ai-mode={config.mode}
      style={tokenStyle(config.tokens)}
    >
      {children}
    </div>,
    container ?? document.body,
  );
}
