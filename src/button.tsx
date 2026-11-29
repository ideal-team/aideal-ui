import React, { forwardRef, useState, useEffect } from 'react';
import { cx } from './cx';
import { useConfig, type Config } from './theme';

interface Shared {
  type?: 'default' | 'primary' | 'dashed' | 'text' | 'link';
  variant?: 'outlined' | 'solid' | 'dashed' | 'text' | 'link' | 'filled';
  color?: 'primary' | 'default' | 'danger';
  size?: Config['size'];
  icon?: React.ReactNode;
  /** Where to place the icon in logical reading order. */
  iconPlacement?: 'start' | 'end';
  /** @deprecated Use iconPlacement. */
  iconPosition?: 'start' | 'end';
  shape?: 'default' | 'round' | 'circle';
  /** Add spacing visually without changing the button's accessible name. */
  autoInsertSpace?: boolean;
  loading?: boolean | { delay?: number; icon?: React.ReactNode };
  disabled?: boolean;
  danger?: boolean;
  block?: boolean;
  ghost?: boolean;
  styles?: Partial<Record<'root' | 'icon' | 'label' | 'content', React.CSSProperties>>;
  classNames?: Partial<Record<'root' | 'icon' | 'label' | 'content', string>>;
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
      ? Math.max(0, loading.delay ?? 0)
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
      iconPosition,
      iconPlacement = iconPosition ?? 'start',
      autoInsertSpace = true,
      style,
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
      (danger
        ? 'danger'
        : appearance === 'solid' || type === 'primary' || type === 'link'
          ? 'primary'
          : 'default');
    const attrs = {
      className: cx('ai-btn', classNames?.root, className),
      style: styles?.root ? { ...styles.root, ...style } : style,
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
          {spin
            ? ((typeof loading === 'object' && loading ? loading.icon : undefined) ?? (
                <span className="ai-spin" />
              ))
            : icon}
        </span>
      ) : null;
    const content = (
      <>
        {iconPlacement === 'start' && mark}
        {children != null && (
          <span
            className={cx(
              classNames?.label,
              classNames?.content,
              autoInsertSpace &&
                !mark &&
                typeof children === 'string' &&
                /^\p{Script=Han}{2}$/u.test(children) &&
                !['link', 'text'].includes(appearance) &&
                'ai-btn-cjk',
            )}
            style={styles?.content ? { ...styles?.label, ...styles.content } : styles?.label}
          >
            {children}
          </span>
        )}
        {iconPlacement === 'end' && mark}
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
