import * as React from 'react';
import { cx } from '../cx';
import { useClientLayoutEffect } from '../controls/field';

const breakpoints = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1600 };
type Scale = number | Partial<Record<keyof typeof breakpoints, number>>;
type Key = string | number;
export interface MasonryItem<T = unknown> {
  /** A stable business identifier, unique within this list. */
  key: Key;
  children?: React.ReactNode;
  data?: T;
  /** Pinned zero-based column, clamped when the container narrows. */
  column?: number;
  /** Reserve at least this many pixels while the content loads. */
  height?: number;
}
export interface MasonryProps<T = unknown>
  extends Omit<React.ComponentPropsWithoutRef<'div'>, 'children'> {
  items?: readonly MasonryItem<T>[];
  /** Used when the item has no children. */
  itemRender?: (item: MasonryItem<T> & { index: number; column: number }) => React.ReactNode;
  /** Number (default 3) or { xs, sm, md, lg, xl, xxl } at container widths 0, 576, 768, 992, 1200, 1600px. */
  columns?: Scale;
  /** Number or responsive breakpoint map in pixels. A pair specifies horizontal then vertical space. */
  gutter?: Scale | readonly [Scale, Scale];
  /** Watch each tile for asynchronous height changes. Image load is always tracked. */
  fresh?: boolean;
  onLayoutChange?: (layout: { key: Key; column: number }[]) => void;
  classNames?: Partial<Record<'root' | 'item', string>>;
  styles?: Partial<Record<'root' | 'item', React.CSSProperties>>;
}
export interface MasonryRef {
  nativeElement: HTMLDivElement;
  refresh: () => void;
}

function resolve(scale: Scale, width: number, columns = false) {
  let selected = columns ? 1 : 0;
  function validate(n: number) {
    if (columns ? !Number.isSafeInteger(n) || n < 1 : !Number.isFinite(n) || n < 0)
      throw new RangeError(
        columns
          ? 'Masonry requires positive integer columns'
          : 'Masonry requires non-negative gaps',
      );
    return n;
  }
  if (typeof scale === 'number') return validate(scale);
  for (const key of Object.keys(breakpoints) as (keyof typeof breakpoints)[]) {
    const n = scale[key];
    if (n === undefined) continue;
    validate(n);
    if (width >= breakpoints[key]) selected = n;
  }
  return selected;
}
function validateItems(items: readonly MasonryItem[]) {
  const keys = new Set<Key>();
  for (const { key, height, column } of items) {
    if (typeof key !== 'string' && (typeof key !== 'number' || !Number.isFinite(key)))
      throw new TypeError('Masonry requires a stable string or number key');
    if (keys.has(key)) throw new Error('Duplicate Masonry item key: ' + key);
    keys.add(key);
    if (height !== undefined && (!Number.isFinite(height) || height < 0))
      throw new RangeError('Masonry requires non-negative item heights');
    if (column !== undefined && (!Number.isSafeInteger(column) || column < 0))
      throw new RangeError('Masonry column must be a non-negative integer');
  }
}

interface Measurement {
  width: number;
  heights: Map<Key, number>;
}
function layout(
  items: readonly MasonryItem[],
  columns: number,
  gap: number,
  heights: Map<Key, number>,
) {
  const next = Array<number>(columns).fill(0);
  let height = 0;
  const positions = items.map((item) => {
    // Stable tie break: keep the first available column in reading direction.
    let column = 0;
    if (item.column !== undefined) column = Math.min(columns - 1, item.column);
    else for (let i = 1; i < columns; i++) if (next[i] < next[column]) column = i;
    const top = next[column];
    const bottom = top + heights.get(item.key)!;
    next[column] = bottom + gap;
    height = Math.max(height, bottom);
    return { key: item.key, column, top };
  });
  return { height, positions };
}

const empty: readonly never[] = [];
function MasonryView<T>(
  {
    items = empty,
    columns = 3,
    gutter = 0,
    fresh = false,
    itemRender,
    onLayoutChange,
    classNames,
    styles,
    className,
    style,
    ...attrs
  }: MasonryProps<T>,
  ref: React.ForwardedRef<MasonryRef>,
) {
  validateItems(items);
  const root = React.useRef<HTMLDivElement>(null),
    grid = React.useRef<HTMLDivElement>(null);
  const [width, resize] = React.useState(0);
  const [measured, save] = React.useState<Measurement | null>(null);
  const schedule = React.useRef<() => void>(() => {});
  React.useImperativeHandle(
    ref,
    () => ({ nativeElement: root.current!, refresh: () => schedule.current() }),
    [],
  );
  const [horizontal, vertical] = Array.isArray(gutter) ? gutter : [gutter, gutter];
  const x = resolve(horizontal, width),
    y = resolve(vertical, width);
  const requested = resolve(columns, width, true);
  // Shrink to one column if there isn't room for the gaps plus a pixel per tile.
  const count = Math.max(1, Math.min(requested, Math.floor((width + x) / (1 + x))));
  const cellWidth = (width - (count - 1) * x) / count;
  const ready =
    width > 0 &&
    measured?.width === cellWidth &&
    items.every((item) => measured.heights.has(item.key));
  const result = ready ? layout(items, count, y, measured.heights) : undefined;

  useClientLayoutEffect(() => {
    const container = grid.current!;
    const win = container.ownerDocument.defaultView!;
    const nodes = Array.from(container.children);
    let active = true;
    let frame: number | undefined;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(queue);
    function measure() {
      frame = undefined;
      if (!active) return;
      const nextWidth = container.clientWidth;
      // First commit the new widths. Reading old heights now would use the old wrapping.
      if (nextWidth !== width) {
        resize(nextWidth);
        return;
      }
      if (!width || !observer) {
        save(null);
        return;
      }
      const heights = new Map<Key, number>();
      items.forEach((item, index) =>
        heights.set(item.key, nodes[index].getBoundingClientRect().height),
      );
      save((prev) =>
        prev?.width === cellWidth &&
        prev.heights.size === heights.size &&
        items.every((item) => prev.heights.get(item.key) === heights.get(item.key))
          ? prev
          : { width: cellWidth, heights },
      );
    }
    function queue() {
      if (!active || frame !== undefined) return;
      frame = win.requestAnimationFrame(measure);
    }
    schedule.current = queue;
    observer?.observe(container);
    if (fresh) nodes.forEach((node) => observer?.observe(node, { box: 'border-box' }));
    if (!observer) win.addEventListener('resize', queue);
    container.addEventListener('load', queue, true);
    container.addEventListener('error', queue, true);
    measure();
    return () => {
      active = false;
      schedule.current = () => {};
      if (frame !== undefined) win.cancelAnimationFrame(frame);
      observer?.disconnect();
      if (!observer) win.removeEventListener('resize', queue);
      container.removeEventListener('load', queue, true);
      container.removeEventListener('error', queue, true);
    };
  }, [items, itemRender, width, cellWidth, count, fresh, styles?.item, classNames?.item]);

  const previous = React.useRef<{ key: Key; column: number }[] | undefined>(undefined);
  React.useEffect(() => {
    if (!onLayoutChange || !result) return;
    const { positions } = result;
    const prior = previous.current;
    if (
      prior?.length === positions.length &&
      positions.every(({ column, key }, i) => prior[i].column === column && prior[i].key === key)
    )
      return;
    previous.current = positions;
    onLayoutChange(positions.map(({ key, column }) => ({ key, column })));
  }, [result, onLayoutChange]);

  return (
    <div
      {...attrs}
      ref={root}
      role="list"
      className={cx('ai-masonry', classNames?.root, className)}
      style={{ minWidth: 0, ...styles?.root, ...style }}
    >
      <div
        ref={grid}
        role="presentation"
        style={
          result
            ? { position: 'relative', height: result.height }
            : {
                display: 'grid',
                alignItems: 'start',
                gridTemplateColumns: 'repeat(' + count + ', minmax(0, 1fr))',
                columnGap: x,
                rowGap: y,
              }
        }
      >
        {items.map((item, index) => {
          const pos = result?.positions[index];
          const column = pos?.column ?? index % count;
          return (
            <div
              key={typeof item.key + ':' + item.key}
              role="listitem"
              data-column={column}
              className={cx('ai-masonry-item', classNames?.item)}
              style={{
                display: 'flow-root',
                minWidth: 0,
                overflowWrap: 'anywhere',
                ...styles?.item,
                boxSizing: 'border-box',
                minHeight: item.height ?? styles?.item?.minHeight,
                ...(pos && {
                  position: 'absolute',
                  top: pos.top,
                  insetInlineStart: 'calc((100% + ' + x + 'px) * ' + column + ' / ' + count + ')',
                  width: 'calc((100% - ' + x * (count - 1) + 'px) / ' + count + ')',
                }),
              }}
            >
              {item.children ?? itemRender?.({ ...item, index, column })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export const Masonry = React.forwardRef(MasonryView) as <T = unknown>(
  props: MasonryProps<T> & React.RefAttributes<MasonryRef>,
) => React.ReactElement;
