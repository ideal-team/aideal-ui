import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
type Width = CSSProperties['width'];
export interface SkeletonProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'> {
  loading?: boolean;
  active?: boolean;
  avatar?: boolean;
  title?: boolean | { width?: Width };
  paragraph?: boolean | { rows?: number; width?: Width | readonly Width[] };
  label?: string;
}
export function Skeleton({
  children,
  loading = true,
  active = false,
  avatar = false,
  title = true,
  paragraph = true,
  label,
  className,
  ...p
}: SkeletonProps) {
  const { locale } = useConfig();
  if (!loading) return <>{children}</>;
  const lines = typeof paragraph === 'object' ? paragraph : {};
  const rows = paragraph ? (lines.rows ?? 3) : 0;
  if (!Number.isInteger(rows) || rows < 0 || rows > 100)
    throw new RangeError('Skeleton expects 0-100 paragraph rows');
  const widths = lines.width ?? '60%';
  const text = label ?? (locale === 'zh-CN' ? '加载中' : 'Loading');
  return (
    <div {...p} className={cx('ai-skeleton', className)} data-active={active}>
      <span role="status" className="ai-skeleton-label">
        {text}
      </span>
      <div aria-hidden="true" className="ai-skeleton-parts">
        {avatar && <span className="ai-skeleton-avatar" />}
        <div className="ai-skeleton-lines">
          {title && (
            <span
              className="ai-skeleton-title"
              style={{ width: (typeof title === 'object' ? title.width : undefined) ?? '40%' }}
            />
          )}
          {Array.from({ length: rows }, (_, i) => (
            <span
              key={i}
              style={{
                width: Array.isArray(widths) ? widths[i] : i === rows - 1 ? widths : undefined,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
