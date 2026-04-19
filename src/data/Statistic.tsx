import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
export interface StatisticProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title' | 'prefix'> {
  title: ReactNode;
  value: number | bigint;
  precision?: number;
  prefix?: ReactNode;
  suffix?: ReactNode;
  formatter?: (value: number | bigint) => ReactNode;
  loading?: boolean;
  groupSeparator?: string;
  decimalSeparator?: string;
}
export function Statistic({
  title,
  value,
  precision,
  prefix,
  suffix,
  formatter,
  loading = false,
  groupSeparator,
  decimalSeparator,
  className,
  ...p
}: StatisticProps) {
  const { locale } = useConfig();
  if (typeof value === 'number' && !Number.isFinite(value))
    throw new RangeError('Expected a finite value');
  if (
    precision !== undefined &&
    (!Number.isInteger(precision) || precision < 0 || precision > 20)
  )
    throw new RangeError('precision must be an integer between 0 and 20');
  function format() {
    if (formatter) return formatter(value);
    const parts = new Intl.NumberFormat(locale, {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision ?? 20,
    }).formatToParts(value);
    return parts
      .map(({ type, value: token }) =>
        type === 'group'
          ? (groupSeparator ?? token)
          : type === 'decimal'
            ? (decimalSeparator ?? token)
            : token,
      )
      .join('');
  }
  return (
    <div {...p} className={cx('ai-statistic', className)} aria-busy={loading}>
      <div className="ai-statistic-title">{title}</div>
      <div className="ai-statistic-number">
        {loading ? (
          locale === 'en-US' ? (
            'Loading'
          ) : (
            '加载中'
          )
        ) : (
          <>
            {prefix}
            {format()}
            {suffix}
          </>
        )}
      </div>
    </div>
  );
}
