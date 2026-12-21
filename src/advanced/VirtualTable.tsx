import * as React from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
import type { TableColumn, TableProps, TableKey } from '../data/Table';
import { virtualRange } from '../data/VirtualList';
export type VirtualColumn<T> = Pick<TableColumn<T>, 'align' | 'key' | 'title' | 'width'> &
  (
    | {
        dataIndex: keyof T;
        render?: (record: T, index: number) => React.ReactNode;
      }
    | {
        render: (record: T, index: number) => React.ReactNode;
        dataIndex?: never;
      }
  );
export interface VirtualTableProps<T extends object>
  extends Pick<TableProps<T>, 'rowKey' | 'caption' | 'dataSource' | 'className' | 'emptyText'> {
  columns: readonly VirtualColumn<T>[];
  /** Body viewport in pixels. Header occupies one extra row. */
  height: number;
  rowHeight?: number;
  overscan?: number;
  virtual?: boolean;
  minWidth?: number;
}
function display(value: unknown) {
  if (value == null) return '—';
  if (['boolean', 'string', 'number'].includes(typeof value)) return String(value);
  throw TypeError('VirtualTable: render nonprimitive values explicitly');
}
export function VirtualTable<T extends object>({
  dataSource,
  columns,
  rowKey,
  caption,
  className,
  emptyText,
  height,
  rowHeight = 40,
  overscan = 2,
  virtual = true,
  minWidth,
}: VirtualTableProps<T>) {
  const config = useConfig();
  const [top, setTop] = React.useState(0);
  const [pinned, pin] = React.useState<TableKey | null>(null);
  const index = React.useMemo(() => {
    const map = new Map<TableKey, number>();
    const keys = dataSource.map((row, i) => {
      const k = typeof rowKey === 'function' ? rowKey(row) : row[rowKey];
      if (typeof k !== 'string' && (typeof k !== 'number' || !Number.isFinite(k)))
        throw TypeError('Invalid row key');
      if (map.has(k)) throw Error('Duplicate VirtualTable row key');
      map.set(k, i);
      return k;
    });
    return { keys, map };
  }, [dataSource, rowKey]);
  if (!columns.length || columns.length !== new Set(columns.map((c) => c.key)).size)
    throw Error('VirtualTable needs nonempty columns with unique keys');
  const { start, end } = virtualRange(dataSource.length, rowHeight, height, top, overscan);
  const rows: number[] = [];
  for (let i = virtual ? start : 0; i < (virtual ? end : dataSource.length); i++) rows.push(i);
  const focus = pinned === null ? undefined : index.map.get(pinned);
  if (virtual && focus !== undefined) {
    if (focus < start) rows.unshift(focus);
    if (focus >= end) rows.push(focus);
  }
  const spacer = (count: number) =>
    count > 0 ? (
      <tr aria-hidden="true">
        <td colSpan={columns.length} style={{ height: count * rowHeight }} />
      </tr>
    ) : null;
  return (
    <div
      className={cx('ai-vtable', className)}
      tabIndex={0}
      style={{ maxHeight: height + rowHeight }}
      onScroll={(e) => setTop(e.currentTarget.scrollTop)}
    >
      <table
        style={{ minWidth }}
        aria-label={caption}
        aria-rowcount={dataSource.length ? dataSource.length + 1 : 2}
      >
        <colgroup>
          {columns.map((c) => (
            <col key={c.key} style={{ width: c.width }} />
          ))}
        </colgroup>
        <thead>
          <tr aria-rowindex={1}>
            {columns.map((c) => (
              <th key={c.key} scope="col" style={{ textAlign: c.align ?? 'start' }}>
                <div style={{ height: rowHeight }}>{c.title}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((i, j) => {
            const row = dataSource[i],
              k = index.keys[i];
            return (
              <React.Fragment key={typeof k + ':' + k}>
                {spacer(i - (j ? rows[j - 1] + 1 : 0))}
                <tr
                  aria-rowindex={i + 2}
                  onFocusCapture={() => pin(k)}
                  onBlurCapture={() => pin(null)}
                >
                  {columns.map((c) => (
                    <td key={c.key} style={{ textAlign: c.align ?? 'start' }}>
                      <div style={{ height: rowHeight }}>
                        {c.render ? c.render(row, i) : display(row[c.dataIndex!])}
                      </div>
                    </td>
                  ))}
                </tr>
              </React.Fragment>
            );
          })}
          {rows.length ? (
            spacer(dataSource.length - rows[rows.length - 1] - 1)
          ) : (
            <tr aria-rowindex={2}>
              <td colSpan={columns.length}>
                {emptyText ?? (config.locale === 'zh-CN' ? '暂无数据' : 'No data')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
