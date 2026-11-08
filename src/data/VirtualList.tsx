import { rowOffsets, measuredRange } from './rowOffsets';
import { useMemo, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactNode, Ref, UIEventHandler } from 'react';
import { cx } from '../cx';

export interface VirtualListHandle {
  scrollToIndex: (
    index: number,
    align?: 'start' | 'center' | 'end' | 'auto',
    adjustment?: number,
  ) => void;
  focus: () => void;
  scrollToPosition: (top?: number, left?: number) => void;
}

export interface VirtualListProps<T> {
  data: readonly T[];
  itemKey: (row: T) => string | number;
  itemHeight: number;
  height: number;
  overscan?: number;
  virtual?: boolean;
  /** Observe rendered rows. itemHeight is the estimate until a row is measured. */
  measure?: boolean;
  'aria-label': string;
  children: (item: T, index: number) => ReactNode;
  listRef?: Ref<VirtualListHandle>;
  scrollWidth?: number;
  /** Sorted row indexes for pinned group headings. */
  stickyIndices?: readonly number[];
  onScroll?: UIEventHandler<HTMLDivElement>;
  className?: string;
}

/** [start, end) covers every partially visible row plus overscan on both sides. */
export function virtualRange(
  count: number,
  itemHeight: number,
  height: number,
  scrollTop: number,
  overscan = 2,
) {
  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    !Number.isSafeInteger(overscan) ||
    overscan < 0 ||
    !Number.isFinite(itemHeight) ||
    itemHeight <= 0 ||
    !Number.isFinite(height) ||
    height <= 0 ||
    !Number.isFinite(scrollTop) ||
    !Number.isFinite(count * itemHeight)
  )
    throw new RangeError('Invalid virtual list dimensions');
  const total = count * itemHeight;
  const top = Math.min(Math.max(0, scrollTop), Math.max(0, total - height));
  const start = Math.max(0, Math.floor(top / itemHeight) - overscan);
  const end = Math.min(count, Math.ceil((top + height) / itemHeight) + overscan);
  return { total, top, start, end };
}

export function VirtualList<T>({
  data,
  itemKey,
  itemHeight,
  height,
  overscan = 2,
  virtual = true,
  measure = false,
  children,
  className,
  listRef,
  scrollWidth,
  stickyIndices,
  onScroll,
  'aria-label': label,
}: VirtualListProps<T>) {
  const container = useRef<HTMLDivElement>(null);
  const [scrollTop, setTop] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const count = data.length;
  const fixed = virtualRange(count, itemHeight, height, scrollTop, overscan);
  const [cache, setCache] = useState(() => new Map<string | number, number>());
  const keys = useMemo(() => (measure ? data.map(itemKey) : null), [measure, data, itemKey]);
  const offsets = useMemo(
    () => keys && rowOffsets(keys.map((key) => cache.get(key) ?? itemHeight)),
    [keys, cache, itemHeight],
  );
  const range = offsets ? measuredRange(offsets, height, scrollTop, overscan) : fixed;
  const pending = useRef<number | null>(null);

  const start = virtual ? range.start : 0;
  const end = virtual ? range.end : count;
  const indices = Array.from({ length: end - start }, (_, i) => i + start);
  const at = (index: number) => offsets?.[index] ?? index * itemHeight;
  let pinned = -1,
    nextHeader = count;
  if (stickyIndices) {
    let lo = 0,
      hi = stickyIndices.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (at(stickyIndices[mid]) <= range.top) lo = mid + 1;
      else hi = mid;
    }
    pinned = stickyIndices[lo - 1] ?? -1;
    nextHeader = stickyIndices[lo] ?? count;
  }
  // A focused control must survive a wheel scroll. Pin at most one extra item.
  if (focused !== null && focused < count) {
    if (focused < start) indices.unshift(focused);
    else if (focused >= end) indices.push(focused);
  }

  if (pinned >= 0 && !indices.includes(pinned)) {
    indices.push(pinned);
    indices.sort((a, b) => a - b);
  }

  useEffect(() => {
    const root = container.current;
    if (!root || !offsets || !keys || typeof ResizeObserver === 'undefined') return;
    let alive = true;
    const observer = new ResizeObserver((entries) => {
      if (!alive) return;
      const changes = new Map<string | number, number>();
      for (const entry of entries) {
        const index = Number(entry.target.getAttribute('aria-posinset')) - 1;
        const key = keys[index];
        const h = entry.contentRect.height;
        if (
          key !== undefined &&
          h > 0 &&
          Number.isFinite(h) &&
          h !== (cache.get(key) ?? itemHeight)
        )
          changes.set(key, h);
      }
      if (!changes.size) return;
      const next = new Map<string | number, number>();
      for (const key of keys) {
        const h = changes.get(key) ?? cache.get(key);
        if (h !== undefined) next.set(key, h);
      }
      const nextOffsets = rowOffsets(keys.map((k) => next.get(k) ?? itemHeight));
      const { top, anchor } = measuredRange(offsets, height, root.scrollTop, 0);
      const within = Math.min(
        top - offsets[anchor],
        Math.max(0, nextOffsets[anchor + 1] - nextOffsets[anchor] - 1),
      );
      const target = Math.max(
        0,
        Math.min(nextOffsets[count] - height, nextOffsets[anchor] + within),
      );
      pending.current = target;
      setTop(target);
      setCache(next);
    });
    const holder = root.firstElementChild;
    if (holder) for (const child of holder.children) observer.observe(child);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [offsets, keys, start, end, pinned, focused, cache, count, height, itemHeight]);

  useEffect(() => {
    if (range.top !== scrollTop && container.current) {
      container.current.scrollTop = range.top;
      setTop(range.top);
    }
  }, [range.top, scrollTop]);

  useImperativeHandle(
    listRef,
    () => ({
      focus() {
        container.current?.focus();
      },
      scrollToPosition(top, left) {
        const el = container.current;
        if (!el) return;
        if (left !== undefined && Number.isFinite(left)) el.scrollLeft = left;
        if (top !== undefined && Number.isFinite(top)) {
          el.scrollTop = Math.max(0, Math.min(range.total - height, top));
          setTop(el.scrollTop);
        }
      },
      scrollToIndex(index, align = 'start', adjustment = 0) {
        if (!container.current || !count) return;
        if (!Number.isSafeInteger(index)) throw new RangeError('Invalid index');
        const row = Math.max(0, Math.min(count - 1, index));
        const rowHeight = offsets ? offsets[row + 1] - offsets[row] : itemHeight;
        if (!Number.isFinite(adjustment)) throw new RangeError('Invalid offset');
        let cover = 0;
        if (stickyIndices?.length) {
          let lo = 0,
            hi = stickyIndices.length;
          while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (stickyIndices[mid] <= row) lo = mid + 1;
            else hi = mid;
          }
          const head = stickyIndices[lo - 1];
          if (head !== undefined && head !== row) cover = at(head + 1) - at(head);
        }
        if (align === 'auto') {
          const top = container.current.scrollTop;
          if (at(row) >= top + cover && at(row + 1) <= top + height) return;
          align = at(row) < top + cover ? 'start' : 'end';
        }
        const offset =
          align === 'center'
            ? (height - rowHeight) / 2
            : align === 'end'
              ? height - rowHeight
              : cover;
        const next = Math.max(
          0,
          Math.min(
            range.total - height,
            (offsets?.[row] ?? row * itemHeight) - offset + adjustment,
          ),
        );
        container.current.scrollTop = next;
        setTop(container.current.scrollTop);
      },
    }),
    [count, height, itemHeight, range.total, offsets, stickyIndices],
  );

  return (
    <div
      role="list"
      aria-label={label}
      tabIndex={0}
      ref={container}
      className={cx('ai-virtual', className)}
      style={{
        height,
        overflowY: 'auto',
        overflowX: scrollWidth ? 'auto' : 'hidden',
        overflowAnchor: 'none',
      }}
      onScroll={(event) => {
        setTop(event.currentTarget.scrollTop);
        onScroll?.(event);
      }}
    >
      <div
        role="presentation"
        ref={(node) => {
          // Apply the anchor only after React has committed the spacer's new height.
          if (node && pending.current !== null && container.current) {
            container.current.scrollTop = pending.current;
            pending.current = null;
          }
        }}
        style={{ height: range.total, position: 'relative', minWidth: scrollWidth }}
      >
        {indices.map((index) => {
          const row = data[index],
            key = itemKey(row);
          return (
            <div
              key={`${typeof key}:${key}`}
              role="listitem"
              aria-setsize={count}
              aria-posinset={index + 1}
              style={{
                position: 'absolute',
                insetInline: 0,
                top:
                  index === pinned
                    ? Math.min(range.top, at(nextHeader) - (at(index + 1) - at(index)))
                    : at(index),
                zIndex: index === pinned ? 1 : undefined,
                height: measure ? undefined : itemHeight,
                overflow: 'hidden',
                boxSizing: 'border-box',
              }}
              onFocusCapture={() => setFocused(index)}
              onBlurCapture={() => setFocused(null)}
            >
              {children(row, index)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
