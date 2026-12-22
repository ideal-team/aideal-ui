import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { VirtualList, type VirtualListHandle } from './VirtualList';

type Key = number | string;
type Align = { align?: 'top' | 'bottom' | 'auto'; offset?: number };
export type ListyScrollTarget =
  | number
  | { top?: number; left?: number }
  | (({ key: Key } | { groupKey: Key } | { index: number }) & Align);
export interface ListyRef {
  scrollTo: (target?: ListyScrollTarget) => void;
  focus: () => void;
}
export interface ListyProps<T, K extends Key = Key> {
  items?: readonly T[];
  rowKey?: keyof T | ((item: T, index: number) => Key);
  itemRender: (item: T, index: number) => React.ReactNode;
  group?: { key: (item: T) => K; title: (key: K, items: readonly T[]) => React.ReactNode };
  height?: number;
  /** Visible rows are measured. The initial estimate is 48px. */
  itemHeight?: number;
  virtual?: boolean;
  sticky?: boolean;
  scrollWidth?: number;
  rowHoverable?: boolean;
  className?: string;
  'aria-label'?: string;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
}
type Entry<T, K> =
  | { id: string; index: number; item: T; kind: 'item' }
  | { id: string; items: T[]; key: K; kind: 'group' };
function id(kind: string, k: unknown) {
  if (typeof k !== 'string' && !(typeof k === 'number' && Number.isFinite(k)))
    throw TypeError('Listy expects a string or finite numeric key');
  return kind + ':' + typeof k + ':' + k;
}
function ListyImpl<T, K extends Key = Key>(
  {
    items = [],
    rowKey,
    itemRender,
    group,
    sticky = false,
    virtual = false,
    height,
    itemHeight = 48,
    scrollWidth,
    rowHoverable = true,
    className,
    'aria-label': label,
    onScroll,
  }: ListyProps<T, K>,
  ref: React.ForwardedRef<ListyRef>,
) {
  const config = useConfig();
  const root = React.useRef<HTMLDivElement>(null);
  const handle = React.useRef<VirtualListHandle>(null);
  const active = virtual && height !== undefined;
  if (
    [height, itemHeight, scrollWidth].some(
      (n) => n !== undefined && (!Number.isFinite(n) || n <= 0),
    )
  )
    throw new RangeError('Invalid Listy dimensions');
  const { rows, positions, indices, groups } = React.useMemo(() => {
    const rows: Entry<T, K>[] = [];
    const positions = new Map<string, number>(),
      indices: number[] = [],
      groups: number[] = [];
    const insert = (entry: Entry<T, K>) => {
      if (positions.has(entry.id)) throw Error('Duplicate Listy row key ' + entry.id);
      positions.set(entry.id, rows.length);
      if (entry.kind === 'item') indices[entry.index] = rows.length;
      else groups.push(rows.length);
      rows.push(entry);
    };
    const append = (item: T, index: number) => {
      const key =
        typeof rowKey === 'function'
          ? rowKey(item, index)
          : rowKey !== undefined
            ? item[rowKey]
            : ((item as { key?: Key } | null)?.key ?? index);
      insert({ id: id('item', key), kind: 'item', item, index });
    };
    if (group) {
      const buckets = new Map<K, number[]>();
      items.forEach((item, i) => {
        const key = group.key(item);
        const groupRows = buckets.get(key);
        if (groupRows) groupRows.push(i);
        else buckets.set(key, [i]);
      });
      for (const [key, entries] of buckets) {
        insert({ id: id('group', key), kind: 'group', key, items: entries.map((i) => items[i]) });
        for (const i of entries) append(items[i], i);
      }
    } else items.forEach(append);
    return { rows, positions, indices, groups };
  }, [items, rowKey, group]);
  React.useImperativeHandle(
    ref,
    () => ({
      focus() {
        if (active) handle.current?.focus();
        else root.current?.focus();
      },
      scrollTo(target = 0) {
        const node = root.current;
        const position = (top?: number, left?: number) => {
          if (active) handle.current?.scrollToPosition(top, left);
          else if (node) {
            if (top !== undefined && Number.isFinite(top)) node.scrollTop = top;
            if (left !== undefined && Number.isFinite(left)) node.scrollLeft = left;
          }
        };
        if (typeof target === 'number') return position(target);
        if (!('index' in target || 'key' in target || 'groupKey' in target))
          return position(target.top, target.left);
        const i =
          'index' in target
            ? indices[target.index]
            : positions.get(
                'groupKey' in target ? id('group', target.groupKey) : id('item', target.key),
              );
        if (i === undefined) return;
        const { align = 'top', offset = 0 } = target;
        if (!Number.isFinite(offset)) throw new RangeError('Invalid offset');
        if (active)
          return handle.current?.scrollToIndex(
            i,
            align === 'top' ? 'start' : align === 'bottom' ? 'end' : 'auto',
            offset,
          );
        const child = node?.children[i];
        if (!node || !child) return;
        const box = child.getBoundingClientRect(),
          parent = node.getBoundingClientRect();
        if (align === 'auto' && box.top >= parent.top && box.bottom <= parent.bottom) return;
        const bottom = align === 'bottom' || (align === 'auto' && box.bottom > parent.bottom);
        node.scrollTop += (bottom ? box.bottom - parent.bottom : box.top - parent.top) + offset;
      },
    }),
    [active, indices, positions],
  );
  const name = label ?? (config.locale === 'en-US' ? 'List' : '列表');
  const classes = cx('ai-listy', rowHoverable && 'ai-listy-hover', className);
  const render = (entry: Entry<T, K>) =>
    entry.kind === 'group' ? (
      <div className="ai-listy-title">{group!.title(entry.key, entry.items)}</div>
    ) : (
      <div className="ai-listy-item">{itemRender(entry.item, entry.index)}</div>
    );
  if (active)
    return (
      <VirtualList
        aria-label={name}
        className={classes}
        data={rows}
        itemKey={(entry) => entry.id}
        height={height}
        itemHeight={itemHeight}
        listRef={handle}
        scrollWidth={scrollWidth}
        stickyIndices={sticky ? groups : undefined}
        onScroll={onScroll}
        measure
      >
        {render}
      </VirtualList>
    );
  return (
    <div
      role="list"
      aria-label={name}
      ref={root}
      tabIndex={height ? 0 : -1}
      className={classes}
      style={{ height, overflow: height ? 'auto' : undefined }}
      onScroll={onScroll}
    >
      {rows.map((entry) => (
        <div
          role="listitem"
          key={entry.id}
          className={cx(entry.kind === 'group' && sticky && 'ai-listy-sticky')}
        >
          {render(entry)}
        </div>
      ))}
    </div>
  );
}
export const Listy = React.forwardRef(ListyImpl) as <T, K extends Key = Key>(
  props: ListyProps<T, K> & React.RefAttributes<ListyRef>,
) => React.ReactElement;
