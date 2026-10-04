import React, { Children, forwardRef } from 'react';
import { cx } from './cx';
type Base = React.HTMLAttributes<HTMLDivElement>;
type Gap = number | 'small' | 'middle' | 'large';
function gap(x: Gap) {
  return typeof x === 'number' ? Math.max(x, 0) : { small: 8, middle: 16, large: 24 }[x];
}
export interface FlexProps extends Base {
  vertical?: boolean;
  gap?: Gap;
  wrap?: boolean;
  align?: React.CSSProperties['alignItems'];
  justify?: React.CSSProperties['justifyContent'];
}
export const Flex = forwardRef<HTMLDivElement, FlexProps>(
  ({ style, vertical, gap: g = 0, align, justify, wrap, ...p }, ref) => (
    <div
      {...p}
      ref={ref}
      style={{
        display: 'flex',
        flexDirection: vertical ? 'column' : 'row',
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : 'nowrap',
        gap: gap(g),
        ...style,
      }}
    />
  ),
);
Flex.displayName = 'Flex';
export interface SpaceProps extends Omit<FlexProps, 'gap'> {
  size?: Gap;
  split?: React.ReactNode;
}
export function Space({
  children,
  split,
  size = 'small',
  style,
  align = 'center',
  vertical,
  ...p
}: SpaceProps) {
  return (
    <Flex
      {...p}
      align={align}
      vertical={vertical}
      gap={size}
      style={{ display: 'inline-flex', ...style }}
    >
      {Children.toArray(children)
        .filter((x) => x !== '')
        .map((item, i) => (
          <React.Fragment key={React.isValidElement(item) ? item.key : i}>
            {i > 0 && split != null && <span aria-hidden>{split}</span>}
            {item}
          </React.Fragment>
        ))}
    </Flex>
  );
}
export function Divider({
  orientation = 'horizontal',
  children,
  className,
  ...p
}: Base & { orientation?: 'vertical' | 'horizontal' }) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cx('ai-divider', className)}
      {...p}
    >
      {children}
    </div>
  );
}
export function Row({ gutter = 0, style, ...p }: Base & { gutter?: Gap | [Gap, Gap] }) {
  const [x, y] = Array.isArray(gutter) ? gutter : [gutter, gutter];
  return (
    <div
      {...p}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(24,minmax(0,1fr))',
        columnGap: gap(x),
        rowGap: gap(y),
        ...style,
      }}
    />
  );
}
function clamp(n: number) {
  return Math.max(1, Math.min(24, Math.round(n) || 24));
}
export function Col({
  span = 24,
  md,
  lg,
  className,
  style,
  ...p
}: Base & { span?: number; md?: number; lg?: number }) {
  return (
    <div
      {...p}
      className={cx('ai-col', className)}
      style={
        {
          '--ai-span': clamp(span),
          '--ai-md': clamp(md ?? span),
          '--ai-lg': clamp(lg ?? md ?? span),
          ...style,
        } as React.CSSProperties
      }
    />
  );
}
export const Grid = Object.assign(Row, { Row, Col });
export const Container = ({ width = 1200, style, ...p }: Base & { width?: number | string }) => (
  <div {...p} style={{ maxWidth: width, marginInline: 'auto', minWidth: 0, ...style }} />
);
export const Layout = Object.assign(
  function Layout({ hasSider, style, ...p }: Base & { hasSider?: boolean }) {
    return <Flex vertical={!hasSider} style={{ minWidth: 0, minHeight: 0, ...style }} {...p} />;
  },
  {
    Header: (p: React.HTMLAttributes<HTMLElement>) => <header {...p} />,
    Sider: (p: React.HTMLAttributes<HTMLElement>) => <aside {...p} />,
    Content: ({
      as: Tag = 'main',
      style,
      ...p
    }: React.HTMLAttributes<HTMLElement> & { as?: 'main' | 'div' | 'section' }) => (
      <Tag style={{ flex: 1, minWidth: 0, ...style }} {...p} />
    ),
    Footer: (p: React.HTMLAttributes<HTMLElement>) => <footer {...p} />,
  },
);
