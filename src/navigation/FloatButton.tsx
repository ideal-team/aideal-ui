import {
  forwardRef,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { observeScroll, readScroll, type ScrollArea } from './scrollFrame';

export interface FloatButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children' | 'content'> {
  label: string;
  type?: 'default' | 'primary';
  shape?: 'circle' | 'square';
  icon?: ReactNode;
  content?: ReactNode;
}

const Floating = forwardRef<HTMLButtonElement, FloatButtonProps>(function Floating(
  { label, icon, content, shape = 'circle', type = 'default', className, disabled, ...attrs },
  ref,
) {
  const config = useConfig();
  return (
    <button
      {...attrs}
      type="button"
      ref={ref}
      aria-label={label}
      className={cx('ai-float-button', className)}
      data-type={type}
      data-shape={shape}
      disabled={disabled ?? config.disabled}
    >
      {icon != null && <span aria-hidden="true">{icon}</span>}
      {content ?? (icon == null ? label : null)}
    </button>
  );
});

export interface BackTopProps extends Omit<FloatButtonProps, 'label'> {
  label?: string;
  target?: () => ScrollArea | null;
  focusTarget?: () => HTMLElement | null;
  visibilityHeight?: number;
  smooth?: boolean;
}
export const BackTop = forwardRef<HTMLButtonElement, BackTopProps>(function BackTop(
  {
    target,
    focusTarget,
    visibilityHeight = 400,
    smooth = true,
    onClick,
    label,
    icon = '↑',
    ...p
  },
  ref,
) {
  const config = useConfig();
  const limit = Number.isFinite(visibilityHeight) ? Math.max(0, visibilityHeight) : 400;
  const [visible, setVisible] = useState(limit === 0);
  useEffect(() => {
    const area = target?.() ?? window;
    return observeScroll(area, () => setVisible(limit === 0 || readScroll(area).scroll >= limit));
  }, [target, limit]);
  if (!visible) return null;
  return (
    <Floating
      {...p}
      ref={ref}
      icon={icon}
      label={label ?? (config.locale === 'zh-CN' ? '回到顶部' : 'Back to top')}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const area = target?.() ?? window;
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        focusTarget?.()?.focus({ preventScroll: true });
        area.scrollTo({ top: 0, behavior: smooth && !reduce ? 'smooth' : 'instant' });
      }}
    />
  );
});
export const FloatButton = Object.assign(Floating, { BackTop });
