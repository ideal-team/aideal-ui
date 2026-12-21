import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> {
  count?: number;
  overflowCount?: number;
  showZero?: boolean;
  dot?: boolean;
  /** Accessible text for the indicator only, leaving wrapped controls intact. */
  label?: string;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  {
    count,
    overflowCount = 99,
    showZero = false,
    dot = false,
    children,
    label,
    className,
    ...rest
  },
  ref,
) {
  const config = useConfig();
  if (
    !Number.isSafeInteger(overflowCount) ||
    overflowCount < 1 ||
    (count !== undefined && (!Number.isSafeInteger(count) || count < 0))
  )
    throw new RangeError('Badge expects non-negative counts and a positive limit');
  const visible = count === undefined ? dot : count > 0 || showZero;
  const short = count !== undefined && count > overflowCount ? overflowCount + '+' : count;
  const text =
    label ??
    (count !== undefined
      ? String(count)
      : config.locale === 'en-US'
        ? 'New activity'
        : '有新消息');
  return (
    <span {...rest} ref={ref} className={cx('ai-badge', className)}>
      {children}
      {visible && (
        <span
          className="ai-badge-mark"
          data-floating={children != null}
          data-dot={dot && count !== 0}
          role="img"
          aria-label={text}
          title={text}
        >
          {(!dot || count === 0) && short}
        </span>
      )}
    </span>
  );
});
