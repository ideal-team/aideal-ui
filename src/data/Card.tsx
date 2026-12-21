import { forwardRef, useId } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

type CardPart = 'header' | 'cover' | 'body' | 'actions';
export interface CardProps extends Omit<ComponentPropsWithoutRef<'article'>, 'title'> {
  title?: ReactNode;
  extra?: ReactNode;
  cover?: ReactNode;
  actions?: ReactNode;
  variant?: 'outlined' | 'borderless';
  size?: 'small' | 'middle' | 'large';
  loading?: boolean;
  fallback?: ReactNode;
  classNames?: Partial<Record<CardPart, string>>;
  styles?: Partial<Record<CardPart, CSSProperties>>;
}

export const Card = forwardRef<HTMLElement, CardProps>(function Card(
  {
    title,
    extra,
    cover,
    actions,
    children,
    className,
    classNames,
    styles,
    variant = 'outlined',
    size,
    loading = false,
    fallback,
    ...rest
  },
  ref,
) {
  const id = useId(),
    config = useConfig();
  const part = (name: CardPart) => ({
    className: cx('ai-card-' + name, classNames?.[name]),
    style: styles?.[name],
  });
  const hasTitle = title != null && typeof title !== 'boolean';
  return (
    <article
      aria-labelledby={hasTitle && !rest['aria-label'] ? id : undefined}
      {...rest}
      aria-busy={loading}
      ref={ref}
      className={cx('ai-card', className)}
      data-size={size ?? config.size}
      data-variant={variant}
    >
      {cover != null && <div {...part('cover')}>{cover}</div>}
      {(hasTitle || extra != null) && (
        <header {...part('header')}>
          {hasTitle && <div id={id}>{title}</div>}
          {extra != null && <div className="ai-card-extra">{extra}</div>}
        </header>
      )}
      <div {...part('body')}>
        {loading ? (fallback ?? (config.locale === 'en-US' ? 'Loading' : '加载中')) : children}
      </div>
      {actions != null && !loading && <footer {...part('actions')}>{actions}</footer>}
    </article>
  );
});
