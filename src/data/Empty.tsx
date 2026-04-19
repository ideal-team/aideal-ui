import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
export interface EmptyProps extends ComponentPropsWithoutRef<'div'> {
  image?: ReactNode;
  description?: ReactNode;
}
function Tray() {
  return (
    <svg
      width="76"
      height="48"
      viewBox="0 0 76 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      focusable="false"
    >
      <path d="M9 25 21 9h34l12 16v15H9z" />
      <path d="M9 25h18l4 6h14l4-6h18M30 17h16" />
    </svg>
  );
}
export const Empty = forwardRef<HTMLDivElement, EmptyProps>(function Empty(
  { image = <Tray />, description, children, className, ...p },
  ref,
) {
  const { locale } = useConfig();
  const label =
    description === undefined ? (locale === 'zh-CN' ? '暂无数据' : 'No data') : description;
  return (
    <div {...p} ref={ref} className={cx('ai-empty', className)}>
      {image != null && image !== false && (
        <div aria-hidden="true" className="ai-empty-image">
          {typeof image === 'string' ? <img src={image} alt="" /> : image}
        </div>
      )}
      {label != null && label !== false && <div role="status">{label}</div>}
      {children}
    </div>
  );
});
