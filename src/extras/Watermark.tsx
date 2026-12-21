import { useId, type ComponentPropsWithoutRef } from 'react';
import { cx } from '../cx';

export interface WatermarkProps extends Omit<ComponentPropsWithoutRef<'div'>, 'content'> {
  content: string;
  rotate?: number;
  width?: number;
  height?: number;
  opacity?: number;
}
export function Watermark({
  content,
  rotate = -24,
  width = 180,
  height = 96,
  opacity = 0.14,
  className,
  children,
  ...p
}: WatermarkProps) {
  const id = 'ai-mark-' + useId().replace(/:/g, '');
  if (
    ![rotate, width, height, opacity].every(Number.isFinite) ||
    width < 1 ||
    height < 1 ||
    opacity < 0 ||
    opacity > 1
  )
    throw new RangeError('Check watermark dimensions and opacity');
  return (
    <div {...p} className={cx('ai-watermark', className)}>
      {children}
      <svg
        aria-hidden="true"
        focusable="false"
        width="100%"
        height="100%"
        className="ai-watermark-layer"
        opacity={opacity}
      >
        <defs>
          <pattern
            id={id}
            patternUnits="userSpaceOnUse"
            width={width}
            height={height}
            patternTransform={'rotate(' + rotate + ')'}
          >
            <text
              x={width / 2}
              y={height / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={14}
              fill="currentColor"
            >
              {content}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={'url(#' + id + ')'} />
      </svg>
    </div>
  );
}
