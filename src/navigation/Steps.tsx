import { forwardRef, type ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

export interface BreadcrumbItem {
  key: string;
  title: ReactNode;
  href?: string;
  disabled?: boolean;
}
export interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
  label?: string;
  separator?: ReactNode;
  className?: string;
  disabled?: boolean;
}

function navigationHref(href?: string) {
  if (!href) return;
  try {
    const parsed = new URL(href, 'https://aideal.invalid/');
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return href;
  } catch {
    return;
  }
}

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  { items, separator = '/', label, disabled, className },
  ref,
) {
  const config = useConfig();
  if (!items.length) return null;
  return (
    <nav
      ref={ref}
      className={cx('ai-breadcrumb', className)}
      aria-label={label ?? (config.locale === 'en-US' ? 'Breadcrumb' : '面包屑')}
    >
      <ol>
        {items.map((item, i) => {
          const current = i === items.length - 1;
          const url =
            current || item.disabled || (disabled ?? config.disabled)
              ? undefined
              : navigationHref(item.href);
          return (
            <li key={item.key}>
              {i > 0 && <span aria-hidden="true">{separator}</span>}
              {url ? (
                <a href={url}>{item.title}</a>
              ) : (
                <span aria-current={current ? 'page' : undefined}>{item.title}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
});

const statusNames = {
  'zh-CN': { wait: '等待中', process: '进行中', finish: '已完成', error: '出错' },
  'en-US': { wait: 'Waiting', process: 'In progress', finish: 'Finished', error: 'Error' },
};
export type StepStatus = keyof (typeof statusNames)['zh-CN'];
export interface StepItem {
  key: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  status?: StepStatus;
}
export interface StepsProps {
  items: readonly StepItem[];
  current?: number;
  status?: StepStatus;
  onChange?: (next: number) => void;
  orientation?: 'horizontal' | 'vertical';
  disabled?: boolean;
  label?: string;
  className?: string;
}

export const Steps = forwardRef<HTMLOListElement, StepsProps>(function Steps(
  {
    items,
    current = 0,
    status = 'process',
    onChange,
    orientation = 'horizontal',
    disabled,
    label,
    className,
  },
  ref,
) {
  const config = useConfig();
  const active = Number.isInteger(current) ? Math.min(items.length, Math.max(0, current)) : 0;
  return (
    <ol
      ref={ref}
      className={cx('ai-steps', className)}
      data-orientation={orientation}
      aria-label={label ?? (config.locale === 'en-US' ? 'Progress' : '步骤')}
    >
      {items.map((item, i) => {
        const state = item.status ?? (i < active ? 'finish' : i > active ? 'wait' : status);
        const heading = (
          <>
            <span aria-hidden="true" className="ai-step-icon">
              {item.icon ?? i + 1}
            </span>
            <span>{item.title}</span>
            <small>{statusNames[config.locale][state]}</small>
          </>
        );
        return (
          <li key={item.key} data-status={state} aria-current={i === active ? 'step' : undefined}>
            {onChange ? (
              <button
                type="button"
                disabled={item.disabled || (disabled ?? config.disabled)}
                onClick={() => {
                  if (active !== i) onChange(i);
                }}
              >
                {heading}
              </button>
            ) : (
              <div>{heading}</div>
            )}
            {item.description != null && (
              <div className="ai-step-description">{item.description}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
});
