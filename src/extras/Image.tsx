import { useState, type ComponentPropsWithoutRef } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { Modal } from '../surface/dialog';
export interface ImageProps extends Omit<ComponentPropsWithoutRef<'img'>, 'children'> {
  src: string;
  alt: string;
  fallback?: string;
  preview?: boolean;
}
function Picture({
  src,
  alt,
  className,
  preview = false,
  fallback,
  srcSet,
  onError,
  ...p
}: ImageProps) {
  const [failed, fail] = useState(0);
  const [open, show] = useState(false);
  const cfg = useConfig();
  const current = failed ? fallback : src;
  if (!current || failed >= 2)
    return alt ? (
      <span role="img" aria-label={alt} className="ai-image-error">
        {alt}
      </span>
    ) : null;
  const img = (
    <img
      {...p}
      className={cx('ai-image', className)}
      src={current}
      alt={alt}
      srcSet={failed ? undefined : srcSet}
      onError={(e) => {
        show(false);
        fail(failed + 1);
        onError?.(e);
      }}
    />
  );
  if (!preview || !alt || failed) return img;
  return (
    <>
      <button
        className="ai-image-preview"
        type="button"
        aria-label={(cfg.locale === 'en-US' ? 'Preview ' : '预览 ') + alt}
        disabled={cfg.disabled}
        onClick={() => show(true)}
      >
        {img}
      </button>
      <Modal
        open={open}
        title={alt}
        onCancel={() => show(false)}
        destroyOnClose
        footer={null}
        width="min(960px,94vw)"
      >
        <img
          src={src}
          srcSet={srcSet}
          referrerPolicy={p.referrerPolicy}
          crossOrigin={p.crossOrigin}
          className="ai-image-large"
          alt={alt}
        />
      </Modal>
    </>
  );
}
export function Image(props: ImageProps) {
  return <Picture key={JSON.stringify([props.src, props.srcSet, props.fallback])} {...props} />;
}
