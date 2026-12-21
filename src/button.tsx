import React, { forwardRef, useState, useEffect } from 'react';
import { cx } from './cx';
import { useConfig, type Config } from './theme';

interface Shared {
  type?: 'default' | 'primary' | 'dashed' | 'text' | 'link';
  variant?: 'outlined' | 'solid' | 'dashed' | 'text' | 'link' | 'filled';
  color?: 'primary' | 'default' | 'danger';
  size?: Config['size'];
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
  shape?: 'default' | 'round' | 'circle';
  loading?: boolean | { delay: number };
  disabled?: boolean;
  danger?: boolean;
  block?: boolean;
  ghost?: boolean;
  styles?: Partial<Record<'icon' | 'label', React.CSSProperties>>;
  classNames?: Partial<Record<'icon' | 'label', string>>;
}
type Native = Shared &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof Shared> & {
    href?: never;
    htmlType?: 'submit' | 'button' | 'reset';
  };
type Link = Shared &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof Shared> & {
    href: string;
    htmlType?: never;
  };
export type ButtonProps = Native | Link;
function useSpinner(loading: Shared['loading']) {
  const busy = !!loading;
  const delay =
    typeof loading === 'object' && loading && Number.isFinite(loading.delay)
      ? Math.max(0, loading.delay)
      : 0;
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(false);
    if (busy && delay > 0) {
      const id = setTimeout(() => setShown(true), delay);
      return () => clearTimeout(id);
    }
  }, [busy, delay]);
  return busy && (!delay || shown);
}
const ButtonBase = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (props, ref) => {
    const {
      type = 'default',
      variant,
      color,
      size,
      shape = 'default',
      icon,
      iconPosition = 'start',
      disabled,
      danger,
      ghost,
      block,
      loading,
      styles,
      classNames,
      className,
      children,
      htmlType = 'button',
      href,
      ...rest
    } = props;
    const ctx = useConfig();
    const locked = (disabled ?? ctx.disabled) || !!loading;
    const spin = useSpinner(loading);
    const appearance =
      variant ?? (type === 'primary' ? 'solid' : type === 'default' ? 'outlined' : type);
    const tone =
      color ??
      (danger ? 'danger' : type === 'primary' || type === 'link' ? 'primary' : 'default');
    const attrs = {
      className: cx('ai-btn', className),
      'data-variant': appearance,
      'data-color': tone,
      'data-size': size ?? ctx.size,
      'data-shape': shape,
      'data-block': block || undefined,
      'data-ghost': ghost || undefined,
      'aria-busy': loading ? true : undefined,
    };
    const mark =
      spin || icon != null ? (
        <span aria-hidden className={cx('ai-btn-mark', classNames?.icon)} style={styles?.icon}>
          {spin ? <span className="ai-spin" /> : icon}
        </span>
      ) : null;
    const content = (
      <>
        {iconPosition === 'start' && mark}
        {children != null && (
          <span className={classNames?.label} style={styles?.label}>
            {children}
          </span>
        )}
        {iconPosition === 'end' && mark}
      </>
    );
    if (typeof href === 'string') {
      const a = rest as React.AnchorHTMLAttributes<HTMLAnchorElement>;
      return (
        <a
          {...a}
          {...attrs}
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={locked ? undefined : href}
          role={locked ? 'link' : a.role}
          aria-disabled={locked || undefined}
          tabIndex={locked ? -1 : a.tabIndex}
          onClick={
            locked
              ? (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }
              : a.onClick
          }
        >
          {content}
        </a>
      );
    }
    return (
      <button
        {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        {...attrs}
        ref={ref as React.Ref<HTMLButtonElement>}
        type={htmlType}
        disabled={locked}
      >
        {content}
      </button>
    );
  },
);
ButtonBase.displayName = 'Button';
export const Button = ButtonBase as {
  (props: Native & React.RefAttributes<HTMLButtonElement>): React.ReactElement | null;
  (props: Link & React.RefAttributes<HTMLAnchorElement>): React.ReactElement | null;
};
