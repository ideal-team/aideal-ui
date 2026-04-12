import { useState } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { Pagination, pageRange, type PaginationProps } from './Pagination';

export interface ListProps<T> extends Omit<ComponentPropsWithoutRef<'ul'>, 'children'> {
  dataSource: readonly T[];
  rowKey: (row: T) => string | number;
  renderItem: (row: T, index: number) => ReactNode;
  split?: boolean;
  loading?: boolean;
  loadingText?: ReactNode;
  emptyText?: ReactNode;
  pagination?: false | Omit<PaginationProps, 'total'>;
  loadMore?: ReactNode;
}

export function List<T>({
  dataSource,
  rowKey,
  renderItem,
  split = true,
  loading = false,
  loadingText,
  emptyText,
  pagination,
  loadMore,
  className,
  ...rest
}: ListProps<T>) {
  const config = useConfig();
  const en = config.locale === 'en-US';
  const pager = pagination || undefined;
  const [page, setPage] = useState(pager?.defaultCurrent ?? 1);
  const [length, setLength] = useState(pager?.defaultPageSize ?? 10);
  const size = pager?.pageSize ?? length;
  const range = pageRange(dataSource.length, pager?.current ?? page, size);
  const rows = pager ? dataSource.slice(range.start, range.end) : dataSource;
  if (pager && loadMore != null) throw new Error('Use either local pagination or loadMore');
  return (
    <>
      <ul
        role="list"
        {...rest}
        className={cx('ai-list', className)}
        data-split={split}
        aria-busy={loading}
      >
        {rows.map((row, index) => {
          const key = rowKey(row);
          return (
            <li key={`${typeof key}:${key}`}>
              {renderItem(row, index + (pager ? range.start : 0))}
            </li>
          );
        })}
      </ul>
      {loading ? (
        <div role="status">{loadingText ?? (en ? 'Loading' : '加载中')}</div>
      ) : (
        !rows.length && <div role="status">{emptyText ?? (en ? 'No data' : '暂无数据')}</div>
      )}
      {loadMore}
      {pager && (
        <Pagination
          {...pager}
          total={dataSource.length}
          current={range.page}
          disabled={loading || (pager.disabled ?? config.disabled)}
          pageSize={size}
          onChange={(next, newSize) => {
            if (pager.current === undefined) setPage(next);
            if (pager.pageSize === undefined) setLength(newSize);
            pager.onChange?.(next, newSize);
          }}
        />
      )}
    </>
  );
}
