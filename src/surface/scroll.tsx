import React, { useRef, useEffect, useState, forwardRef } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { Button } from '../button';
export interface XScrollProps extends React.HTMLAttributes<HTMLDivElement> {
  axis?: 'x' | 'y' | 'both';
  label: string;
}
export const XScroll = forwardRef<HTMLDivElement, XScrollProps>(
  ({ axis = 'both', label, className, ...p }, ref) => (
    <div
      tabIndex={0}
      role="region"
      aria-label={label}
      {...p}
      className={cx('ai-scroll', className)}
      data-axis={axis}
      ref={ref}
    />
  ),
);
XScroll.displayName = 'XScroll';
export function ResizeObserver({
  children,
  onResize,
  disabled,
}: React.PropsWithChildren<{ onResize: (rect: DOMRectReadOnly) => void; disabled?: boolean }>) {
  const ref = useRef<HTMLDivElement>(null);
  const fn = useRef(onResize);
  useEffect(() => {
    fn.current = onResize;
  }, [onResize]);
  useEffect(() => {
    const el = ref.current;
    if (!el || disabled || !globalThis.ResizeObserver) return;
    const observer = new globalThis.ResizeObserver((entries) => {
      const current = entries.find((e) => e.target === el);
      if (current) fn.current(current.contentRect);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [disabled]);
  return <div ref={ref}>{children}</div>;
}
export interface InfiniteScrollProps extends Omit<XScrollProps, 'axis'> {
  hasMore: boolean;
  loadMore: (signal: AbortSignal) => Promise<unknown>;
  threshold?: number;
  onLoadError?: (error: unknown) => void;
}
export function InfiniteScroll({
  children,
  hasMore,
  loadMore,
  onLoadError,
  onScroll,
  threshold = 64,
  ...p
}: InfiniteScrollProps) {
  const [state, set] = useState<'idle' | 'busy' | 'failed'>('idle');
  const active = useRef<AbortController | null>(null);
  const zh = useConfig().locale === 'zh-CN';
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  async function load() {
    if (active.current || !hasMore) return;
    const controller = new AbortController();
    active.current = controller;
    set('busy');
    try {
      await loadMore(controller.signal);
      if (!controller.signal.aborted) set('idle');
    } catch (err) {
      if (!controller.signal.aborted) {
        set('failed');
        onLoadError?.(err);
      }
    } finally {
      if (active.current === controller) active.current = null;
    }
  }
  return (
    <XScroll
      {...p}
      axis="y"
      aria-busy={state === 'busy'}
      onScroll={(e) => {
        onScroll?.(e);
        const el = e.currentTarget;
        if (
          !e.defaultPrevented &&
          state === 'idle' &&
          el.scrollHeight - el.scrollTop - el.clientHeight <= Math.max(0, threshold)
        )
          void load();
      }}
    >
      {children}
      {hasMore && (
        <Button loading={state === 'busy'} onClick={() => void load()}>
          {state === 'failed' ? (zh ? '加载失败，重试' : 'Retry') : zh ? '加载更多' : 'Load more'}
        </Button>
      )}
    </XScroll>
  );
}
