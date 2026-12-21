import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

export interface TimelineItem {
  key: string | number;
  children: ReactNode;
  label?: ReactNode;
  dot?: ReactNode;
  color?: string;
}
export interface TimelineProps
  extends Omit<ComponentPropsWithoutRef<'ol'>, 'children' | 'reversed'> {
  items: readonly TimelineItem[];
  reverse?: boolean;
  pending?: ReactNode;
  pendingDot?: ReactNode;
}
export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
  { items, reverse = false, pending, pendingDot, className, ...rest },
  ref,
) {
  const config = useConfig();
  const rows = items.map(({ key, label, children, dot, color }) => (
    <li key={`event-${typeof key}:${key}`}>
      <span className="ai-timeline-dot" style={{ color }} aria-hidden="true">
        {dot ?? '●'}
      </span>
      {label != null && <div className="ai-timeline-label">{label}</div>}
      <div>{children}</div>
    </li>
  ));
  if (pending != null && pending !== false)
    rows.push(
      <li key="pending">
        <span className="ai-timeline-dot" aria-hidden="true">
          {pendingDot ?? '○'}
        </span>
        <div role="status">
          {pending === true ? (config.locale === 'en-US' ? 'Pending' : '处理中') : pending}
        </div>
      </li>,
    );
  if (reverse) rows.reverse();
  return (
    <ol role="list" {...rest} ref={ref} className={cx('ai-timeline', className)}>
      {rows}
    </ol>
  );
});
