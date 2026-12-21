import type { ComponentPropsWithoutRef } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
export interface ProgressProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  label: string;
  percent?: number;
  status?: 'normal' | 'success' | 'exception';
  showInfo?: boolean;
  format?: (percent: number | undefined) => string;
}
export function Progress({
  label,
  percent,
  status = 'normal',
  showInfo = true,
  format,
  className,
  ...p
}: ProgressProps) {
  const en = useConfig().locale === 'en-US';
  if (percent !== undefined && !Number.isFinite(percent))
    throw new RangeError('Expected finite progress');
  const n =
    percent === undefined
      ? status === 'success'
        ? 100
        : undefined
      : Math.max(0, Math.min(100, percent));
  const base = format ? format(n) : n === undefined ? (en ? 'Pending' : '进行中') : n + '%';
  const state =
    status === 'exception'
      ? en
        ? 'Failed'
        : '失败'
      : status === 'success'
        ? en
          ? 'Done'
          : '已完成'
        : '';
  const caption =
    state && n === undefined && !format ? state : state ? [base, state].join(' · ') : base;
  return (
    <div {...p} className={cx('ai-progress', className)} data-status={status}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={n}
        aria-valuetext={caption}
        className="ai-progress-track"
      >
        <span
          className="ai-progress-fill"
          data-unknown={n === undefined && status === 'normal'}
          style={{ inlineSize: n === undefined ? (status === 'normal' ? '33%' : '0%') : n + '%' }}
        />
      </div>
      {(showInfo || state) && <span aria-hidden="true">{showInfo ? caption : state}</span>}
    </div>
  );
}
