import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactNode, Ref, UIEventHandler } from 'react';
import { cx } from '../cx';

export interface VirtualListHandle {
  scrollToIndex: (index: number, align?: 'start' | 'center' | 'end') => void;
  focus: () => void;
}

export interface VirtualListProps<T> {
  data: readonly T[];
  itemKey: (row: T) => string | number;
  itemHeight: number;
  height: number;
  overscan?: number;
  virtual?: boolean;
  'aria-label': string;
  children: (item: T, index: number) => ReactNode;
  listRef?: Ref<VirtualListHandle>;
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
  children,
  className,
  listRef,
  onScroll,
  'aria-label': label,
}: VirtualListProps<T>) {
  const container = useRef<HTMLDivElement>(null);
  const [scrollTop, setTop] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const count = data.length;
  const range = virtualRange(count, itemHeight, height, scrollTop, overscan);
  const start = virtual ? range.start : 0;
  const end = virtual ? range.end : count;
  const indices = Array.from({ length: end - start }, (_, i) => i + start);
  // A focused control must survive a wheel scroll. Pin at most one extra item.
  if (focused !== null && focused < count) {
    if (focused < start) indices.unshift(focused);
    else if (focused >= end) indices.push(focused);
  }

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
      scrollToIndex(index, align = 'start') {
        if (!container.current || !count) return;
        if (!Number.isSafeInteger(index)) throw new RangeError('Invalid index');
        const row = Math.max(0, Math.min(count - 1, index));
        const offset =
          align === 'center'
            ? (height - itemHeight) / 2
            : align === 'end'
              ? height - itemHeight
              : 0;
        const next = Math.max(0, Math.min(range.total - height, row * itemHeight - offset));
        container.current.scrollTop = next;
        setTop(container.current.scrollTop);
      },
    }),
    [count, height, itemHeight, range.total],
  );

  return (
    <div
      role="list"
      aria-label={label}
      tabIndex={0}
      ref={container}
      className={cx('ai-virtual', className)}
      style={{ height, overflowY: 'auto', overflowX: 'hidden', overflowAnchor: 'none' }}
      onScroll={(event) => {
        setTop(event.currentTarget.scrollTop);
        onScroll?.(event);
      }}
    >
      <div role="presentation" style={{ height: range.total, position: 'relative' }}>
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
                top: index * itemHeight,
                height: itemHeight,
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
