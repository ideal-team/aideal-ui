import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import { cx } from '../cx';

export interface DescriptionItem {
  key: string | number;
  label: ReactNode;
  children: ReactNode;
  span?: number | 'full';
}
export interface DescriptionsProps extends Omit<ComponentPropsWithoutRef<'dl'>, 'children'> {
  items: readonly DescriptionItem[];
  column?: number;
  bordered?: boolean;
  layout?: 'horizontal' | 'vertical';
  placeholder?: ReactNode;
}
function gridCount(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 24)
    throw new RangeError('Expected a grid count from 1 to 24');
  return n;
}
export const Descriptions = forwardRef<HTMLDListElement, DescriptionsProps>(function Descriptions(
  {
    column = 3,
    bordered = false,
    layout = 'horizontal',
    items,
    placeholder = '—',
    className,
    style,
    ...rest
  },
  ref,
) {
  return (
    <div className="ai-description-wrapper">
      <dl
        {...rest}
        data-layout={layout}
        data-bordered={bordered}
        ref={ref}
        className={cx('ai-descriptions', className)}
        style={{ '--ai-desc-columns': gridCount(column), ...style } as CSSProperties}
      >
        {items.map(({ key, label, children, span = 1 }) => (
          <div
            key={key}
            style={
              {
                '--ai-desc-span': span === 'full' ? column : Math.min(column, gridCount(span)),
              } as CSSProperties
            }
          >
            <dt>{label}</dt>
            <dd>{children ?? placeholder}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
});
