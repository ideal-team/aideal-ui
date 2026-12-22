import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { TableFilter, useTableFilters } from './tableFilter';
import { useConfig } from '../theme';
import { useRowSelection, type TableRowSelection } from './useRowSelection';
import { cx } from '../cx';
import { Pagination, pageRange } from './Pagination';
import type { PaginationProps } from './Pagination';

export type TableKey = string | number;
export type TableSort = { columnKey: string; order: 'ascend' | 'descend' };
export type TableFilterValue = TableKey | boolean;
export interface TableFilterOption {
  text: ReactNode;
  value: TableFilterValue;
  disabled?: boolean;
}
export type TableFilters = Record<string, TableFilterValue[] | null>;
export type TableColumn<T> = {
  key: string;
  title: ReactNode;
  align?: 'start' | 'center' | 'end';
  width?: CSSProperties['width'];
  filters?: readonly TableFilterOption[];
  /** Multiple by default. Set false for a single radio choice. */
  filterMultiple?: boolean;
  /** A null value means a controlled column with no active filter. */
  filteredValue?: readonly TableFilterValue[] | null;
  defaultFilteredValue?: readonly TableFilterValue[] | null;
  /** Omit for remote filtering. Within a column, matching any selected value is enough. */
  onFilter?: (value: TableFilterValue, record: T) => boolean;
  /** true requests external sorting, a comparator enables local sorting. */
  sorter?: true | ((a: T, b: T) => number);
} & (
  | { dataIndex: keyof T; render?: (record: T, pageIndex: number) => ReactNode }
  | { dataIndex?: never; render: (record: T, pageIndex: number) => ReactNode }
);

export interface TableProps<T extends object> {
  caption: string;
  /** filters supplies { text, value } options. filterMultiple defaults to true.
   * Use onFilter for local matching and filteredValue or defaultFilteredValue to set choices.
   */
  columns: readonly TableColumn<T>[];
  dataSource: readonly T[];
  rowKey:
    | ((record: T) => TableKey)
    | {
        [K in keyof T]-?: T[K] extends TableKey ? K : never;
      }[keyof T];
  rowSelection?: TableRowSelection<T>;
  sort?: TableSort | null;
  defaultSort?: TableSort;
  onSortChange?: (sort: TableSort | null) => void;
  /** Proposed column values, with null for cleared columns. */
  onFilterChange?: (filters: TableFilters, columnKey: string) => void;
  /** Applies to complete local data only. For server paging, mount Pagination separately. */
  pagination?: false | Omit<PaginationProps, 'total'>;
  emptyText?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  loadingText?: ReactNode;
  tableRef?: Ref<HTMLTableElement>;
  className?: string;
  style?: CSSProperties;
}

function display(value: unknown): ReactNode {
  if (value == null) return '—';
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return String(value);
  throw new TypeError('Provide a column render function for non-primitive data');
}

function toRows<T extends object>(data: readonly T[], rowKey: TableProps<T>['rowKey']) {
  const keys = new Set<TableKey>();
  return data.map((record) => {
    const key = typeof rowKey === 'function' ? rowKey(record) : record[rowKey];
    if (typeof key !== 'string' && (typeof key !== 'number' || !Number.isFinite(key)))
      throw new TypeError('Each row requires a string or finite numeric key');
    if (keys.has(key)) throw new Error(`Duplicate row key: ${key}`);
    keys.add(key);
    return { record, key };
  });
}

export function Table<T extends object>({
  dataSource,
  columns,
  rowKey,
  caption,
  className,
  style,
  tableRef,
  rowSelection,
  pagination,
  sort,
  defaultSort,
  onSortChange,
  onFilterChange,
  emptyText,
  loading,
  loadingText,
  disabled: disabledProp,
}: TableProps<T>) {
  const config = useConfig();
  const en = config.locale === 'en-US';
  const disabled = !!loading || (disabledProp ?? config.disabled);
  const [innerSort, setSort] = useState<TableSort | null>(defaultSort ?? null);
  const active = sort === undefined ? innerSort : sort;
  const pager = pagination || undefined;
  const { values, predicates, signature, commit } = useTableFilters(columns, onFilterChange);
  const [localPage, setPage] = useState({ page: pager?.defaultCurrent ?? 1, signature });
  // Only an accepted change to the effective filters resets an uncontrolled page.
  if (localPage.signature !== signature) setPage({ page: 1, signature });
  const [localSize, setSize] = useState(pager?.defaultPageSize ?? 10);
  const size = pager?.pageSize ?? localSize;
  const sorter = columns.find((c) => c.key === active?.columnKey)?.sorter;
  const order = active?.order;
  const rows = useMemo(() => {
    // Decorate first. Sorting the new array never mutates the caller's order.
    const all = toRows(dataSource, rowKey);
    const copy = predicates.length
      ? all.filter(({ record }) => predicates.every((match) => match(record)))
      : all;
    if (typeof sorter === 'function') {
      const sign = order === 'descend' ? -1 : 1;
      copy.sort((a, b) => sign * sorter(a.record, b.record));
    }
    return copy;
  }, [dataSource, rowKey, sorter, order, predicates]);
  const range = pageRange(rows.length, pager?.current ?? localPage.page, size);

  const visible = pager ? rows.slice(range.start, range.end) : rows;
  const selection = useRowSelection(rowSelection, rows, visible, disabled, en);

  if (columns.length === 0 || new Set(columns.map((c) => c.key)).size !== columns.length)
    throw new Error('Table requires at least one column and unique column keys');

  function changePage(next: number, pageSize: number) {
    if (pager?.current === undefined) setPage({ page: next, signature });
    if (pager?.pageSize === undefined) setSize(pageSize);
    pager?.onChange?.(next, pageSize);
  }

  function toggle(columnKey: string) {
    const previous = active?.columnKey === columnKey ? active.order : undefined;
    const next: TableSort | null =
      previous === 'descend'
        ? null
        : { columnKey, order: previous === 'ascend' ? 'descend' : 'ascend' };
    if (sort === undefined) setSort(next);
    onSortChange?.(next);
  }

  return (
    <div
      className={cx('ai-table', className)}
      style={style}
      data-filters={columns.some((c) => c.filters?.length) || undefined}
    >
      {loading && <div role="status">{loadingText ?? (en ? 'Loading' : '加载中')}</div>}
      <div className="ai-table-scroll" role="region" aria-label={caption} tabIndex={0}>
        <table ref={tableRef} aria-busy={!!loading}>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {selection && (
                <th scope="col" className="ai-table-selection">
                  {selection.header}
                </th>
              )}
              {columns.map((c) => {
                const current =
                  c.sorter && active?.columnKey === c.key ? active.order : undefined;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    style={{ textAlign: c.align ?? 'start', width: c.width }}
                    aria-sort={current && (current === 'ascend' ? 'ascending' : 'descending')}
                  >
                    {c.sorter ? (
                      <button type="button" disabled={disabled} onClick={() => toggle(c.key)}>
                        {c.title}{' '}
                        <span aria-hidden="true">
                          {current === 'ascend' ? '↑' : current ? '↓' : '↕'}
                        </span>
                      </button>
                    ) : (
                      c.title
                    )}
                    {!!c.filters?.length && (
                      <TableFilter
                        name={typeof c.title === 'string' ? c.title : c.key}
                        options={c.filters}
                        multiple={c.filterMultiple !== false}
                        disabled={disabled}
                        en={en}
                        selected={values.get(c.key)!}
                        apply={(next) => commit(c, next)}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ record, key }, index) => (
              <tr key={`${typeof key}:${key}`} data-selected={selection?.has(key) || undefined}>
                {selection && <td className="ai-table-selection">{selection.cell(key)}</td>}
                {columns.map((c) => (
                  <td key={c.key} style={{ textAlign: c.align ?? 'start' }}>
                    {c.render ? c.render(record, index) : display(record[c.dataIndex!])}
                  </td>
                ))}
              </tr>
            ))}
            {!visible.length && !loading && (
              <tr>
                <td colSpan={columns.length + (selection ? 1 : 0)} className="ai-table-empty">
                  {emptyText ?? (en ? 'No data' : '暂无数据')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pager && (
        <Pagination
          {...pager}
          current={range.page}
          pageSize={size}
          total={rows.length}
          disabled={disabled || !!pager.disabled}
          onChange={changePage}
        />
      )}
    </div>
  );
}
