import { forwardRef, useState } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

export interface AvatarProps extends Omit<ComponentPropsWithoutRef<'span'>, 'onError'> {
  src?: string;
  srcSet?: string;
  alt: string;
  shape?: 'circle' | 'square';
  size?: number | 'small' | 'middle' | 'large';
  icon?: ReactNode;
  onError?: () => void;
}
type PictureProps = Pick<AvatarProps, 'src' | 'srcSet' | 'icon' | 'onError' | 'children'>;
function Picture({ src, srcSet, icon, children, onError }: PictureProps) {
  const [failed, setFailed] = useState(false);
  if (src && !failed)
    return (
      <img
        src={src}
        srcSet={srcSet}
        alt=""
        onError={() => {
          setFailed(true);
          onError?.();
        }}
      />
    );
  return <span aria-hidden="true">{icon ?? children ?? '?'}</span>;
}

const sizes = { small: 24, middle: 32, large: 48 };
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  {
    src,
    srcSet,
    alt,
    shape = 'circle',
    size,
    icon,
    onError,
    children,
    className,
    style,
    ...rest
  },
  ref,
) {
  const config = useConfig();
  const pixels = typeof size === 'number' ? size : sizes[size ?? config.size];
  if (!Number.isFinite(pixels) || pixels <= 0)
    throw new RangeError('Expected a positive avatar size');
  return (
    <span
      {...rest}
      ref={ref}
      className={cx('ai-avatar', className)}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt || undefined}
      data-shape={shape}
      style={{ inlineSize: pixels, blockSize: pixels, fontSize: pixels * 0.4, ...style }}
    >
      <Picture
        key={JSON.stringify([src, srcSet])}
        src={src}
        srcSet={srcSet}
        icon={icon}
        onError={onError}
      >
        {children}
      </Picture>
    </span>
  );
});
