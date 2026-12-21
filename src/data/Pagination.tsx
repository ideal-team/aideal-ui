import { forwardRef, useState } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';

export interface PaginationLabels {
  navigation: string;
  previous: string;
  next: string;
  page: (index: number) => string;
  jump: (index: number) => string;
  pageSize: string;
  goTo: string;
}

const labels: PaginationLabels = {
  navigation: '分页',
  previous: '上一页',
  next: '下一页',
  page: (n) => `第 ${n} 页`,
  jump: (n) => `跳到第 ${n} 页`,
  pageSize: '每页条数',
  goTo: '输入页码并按回车跳转',
};

const labelsEn: PaginationLabels = {
  navigation: 'Pagination',
  previous: 'Previous page',
  next: 'Next page',
  page: (n) => `Page ${n}`,
  jump: (n) => `Jump to page ${n}`,
  pageSize: 'Rows per page',
  goTo: 'Enter a page number and press Enter',
};

export interface PaginationProps
  extends Omit<ComponentPropsWithoutRef<'nav'>, 'onChange' | 'children'> {
  total: number;
  current?: number;
  defaultCurrent?: number;
  pageSize?: number;
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  onChange?: (page: number, pageSize: number) => void;
  onShowSizeChange?: (previousPage: number, pageSize: number) => void;
  showTotal?: (total: number, range: [number, number]) => ReactNode;
  disabled?: boolean;
  hideOnSinglePage?: boolean;
  showSizeChanger?: boolean;
  showQuickJumper?: boolean;
  locale?: Partial<PaginationLabels>;
}

function valid(value: number, min = 1) {
  if (!Number.isSafeInteger(value) || value < min)
    throw new RangeError(`Pagination expects a safe integer ≥ ${min}, got ${value}`);
  return value;
}

/** Shared by the renderer and the slice that feeds the table. End is exclusive. */
export function pageRange(total: number, current: number, pageSize: number) {
  const pages = Math.max(1, Math.ceil(valid(total, 0) / valid(pageSize)));
  const page = Math.min(valid(current), pages);
  const start = (page - 1) * pageSize;
  return { pages, page, start, end: Math.min(total, start + pageSize) };
}

function windowItems(page: number, pages: number) {
  // Never allocate in proportion to total. Clamp before adding for MAX_SAFE_INTEGER.
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const items: Array<number | 'back' | 'forward'> = [];
  if (start > 1) items.push(1);
  if (start === 3) items.push(2);
  if (start > 3) items.push('back');
  const end = Math.min(start + 4, pages);
  for (let i = start; i <= end; i++) items.push(i);
  if (end === pages - 2) items.push(pages - 1);
  if (end < pages - 2) items.push('forward');
  if (end < pages) items.push(pages);
  return items;
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    total,
    current,
    defaultCurrent = 1,
    pageSize,
    defaultPageSize = 10,
    pageSizeOptions = [10, 20, 50, 100],
    showSizeChanger = total > 50,
    hideOnSinglePage,
    disabled: disabledProp,
    showTotal,
    showQuickJumper,
    onChange,
    onShowSizeChange,
    className,
    locale,
    ...rest
  },
  ref,
) {
  const [localPage, setPage] = useState(defaultCurrent);
  const [localSize, setSize] = useState(defaultPageSize);
  const size = pageSize ?? localSize;
  const { pages, page, start, end } = pageRange(total, current ?? localPage, size);
  const config = useConfig();
  const disabled = disabledProp ?? config.disabled;
  const text = { ...(config.locale === 'en-US' ? labelsEn : labels), ...locale };
  if (hideOnSinglePage && pages === 1) return null;

  function request(target: number, nextSize = size) {
    const next = pageRange(total, target, nextSize).page;
    if (disabled || (next === page && size === nextSize)) return;
    if (current === undefined) setPage(next);
    if (size !== nextSize) {
      if (pageSize === undefined) setSize(nextSize);
      onShowSizeChange?.(page, nextSize);
    }
    onChange?.(next, nextSize);
  }

  return (
    <nav
      aria-label={text.navigation}
      {...rest}
      ref={ref}
      className={cx('ai-pagination', className)}
    >
      {showTotal?.(total, [total ? start + 1 : 0, end])}
      <button type="button" disabled={disabled || page === 1} onClick={() => request(page - 1)}>
        {text.previous}
      </button>
      {windowItems(page, pages).map((item) => {
        const target =
          typeof item === 'number'
            ? item
            : item === 'back'
              ? Math.max(1, page - 5)
              : Math.min(pages, page + 5);
        return (
          <button
            key={item}
            type="button"
            disabled={disabled || !total}
            aria-label={typeof item === 'number' ? text.page(target) : text.jump(target)}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => request(target)}
          >
            {typeof item === 'number' ? item : '…'}
          </button>
        );
      })}
      <button
        type="button"
        disabled={disabled || page === pages}
        onClick={() => request(page + 1)}
      >
        {text.next}
      </button>
      {showSizeChanger && (
        <select
          aria-label={text.pageSize}
          disabled={disabled}
          value={size}
          onChange={(e) => request(page, Number(e.currentTarget.value))}
        >
          {[...new Set([size, ...pageSizeOptions.map((v) => valid(v))])]
            .sort((a, b) => a - b)
            .map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
        </select>
      )}
      {showQuickJumper && pages > 1 && (
        <input
          aria-label={text.goTo}
          disabled={disabled}
          inputMode="numeric"
          placeholder={String(page)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            const field = event.currentTarget;
            const n = Number(field.value);
            if (/^[0-9]+$/.test(field.value) && Number.isSafeInteger(n) && n >= 1) request(n);
            field.value = '';
          }}
        />
      )}
    </nav>
  );
});
