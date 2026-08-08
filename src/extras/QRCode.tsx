import { QRCodeSVG } from 'qrcode.react';
import type { ComponentPropsWithoutRef } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
export interface QRCodeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  label: string;
  value: string;
  size?: number;
  errorLevel?: 'L' | 'M' | 'Q' | 'H';
  status?: 'active' | 'loading' | 'expired' | 'scanned';
  onRefresh?: () => void;
  bordered?: boolean;
}
export function QRCode({
  label,
  value,
  size = 160,
  errorLevel = 'M',
  status = 'active',
  onRefresh,
  bordered = true,
  className,
  style,
  ...p
}: QRCodeProps) {
  const { locale, disabled } = useConfig();
  const en = locale === 'en-US';
  if (!Number.isSafeInteger(size) || size < 32 || size > 4096)
    throw new RangeError('Use a QR size between 32 and 4096');
  if (status === 'active' && (!value || new TextEncoder().encode(value).length > 900))
    throw new RangeError('Use 1–900 UTF-8 bytes for an active QR code');
  return (
    <div
      {...p}
      className={cx('ai-qrcode', className)}
      data-bordered={bordered}
      style={{ inlineSize: size, ...style }}
    >
      {status === 'active' ? (
        <QRCodeSVG
          size={size}
          role="img"
          aria-label={label}
          title={label}
          value={value}
          level={errorLevel}
          bgColor="#ffffff"
          fgColor="#000000"
          marginSize={4}
        />
      ) : (
        <>
          <span role="status">
            {status === 'loading'
              ? en
                ? 'Loading'
                : '加载中'
              : status === 'scanned'
                ? en
                  ? 'Scanned'
                  : '已扫描'
                : en
                  ? 'Expired'
                  : '已过期'}
          </span>
          {status === 'expired' && onRefresh && (
            <button type="button" disabled={disabled} onClick={onRefresh}>
              {en ? 'Refresh' : '刷新'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
