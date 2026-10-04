import React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
export function Icon({
  label,
  children,
  viewBox = '0 0 24 24',
  ...rest
}: Omit<React.SVGAttributes<SVGSVGElement>, 'role' | 'aria-hidden' | 'aria-label'> & {
  label?: string;
}) {
  return (
    <svg
      width="1em"
      height="1em"
      fill="currentColor"
      {...rest}
      focusable="false"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      viewBox={viewBox}
    >
      {children}
    </svg>
  );
}
export type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  disabled?: boolean;
};
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  ({ href, disabled = false, onClick, tabIndex, className, ...rest }, ref) => (
    <a
      {...rest}
      ref={ref}
      className={cx('ai-link', className)}
      href={disabled ? undefined : href}
      aria-disabled={disabled || undefined}
      role={disabled ? 'link' : rest.role}
      tabIndex={disabled ? -1 : tabIndex}
      onClick={
        disabled
          ? (e) => {
              e.preventDefault();
              e.stopPropagation();
            }
          : onClick
      }
    />
  ),
);
Link.displayName = 'Link';
function Title({
  level = 1,
  ...p
}: React.HTMLAttributes<HTMLHeadingElement> & { level?: 1 | 2 | 3 | 4 | 5 | 6 }): React.JSX.Element {
  return React.createElement('h' + level, p);
}
function Paragraph({
  rows,
  style,
  ...p
}: React.HTMLAttributes<HTMLParagraphElement> & { rows?: number }) {
  return (
    <p
      {...p}
      style={
        rows && rows > 0
          ? {
              display: '-webkit-box',
              WebkitLineClamp: Math.floor(rows),
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              ...style,
            }
          : style
      }
    />
  );
}
function Text({
  strong,
  code,
  mark,
  secondary,
  children,
  style,
  ...p
}: React.HTMLAttributes<HTMLSpanElement> & {
  strong?: boolean;
  code?: boolean;
  mark?: boolean;
  secondary?: boolean;
}) {
  let value = children;
  if (code) value = <code>{value}</code>;
  if (mark) value = <mark>{value}</mark>;
  if (strong) value = <strong>{value}</strong>;
  return (
    <span {...p} style={{ color: secondary ? 'var(--ai-muted)' : undefined, ...style }}>
      {value}
    </span>
  );
}
export const Typography = { Title, Text, Paragraph, Link };
export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  color?: 'primary' | 'danger' | 'default';
  icon?: React.ReactNode;
  closeLabel?: string;
  onClose?: React.MouseEventHandler<HTMLButtonElement>;
}
export function Tag({
  color = 'default',
  icon,
  onClose,
  children,
  closeLabel,
  className,
  ...p
}: TagProps) {
  const zh = useConfig().locale === 'zh-CN';
  const name = typeof children === 'string' ? children : '';
  return (
    <span {...p} className={cx('ai-tag', className)} data-color={color}>
      {icon}
      {children}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel ?? (zh ? '移除' : 'Remove ') + name}
        >
          ×
        </button>
      )}
    </span>
  );
}
