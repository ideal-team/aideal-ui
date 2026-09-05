import React, { useEffect, useId, useRef } from 'react';
import { Button } from '../button';
import { useConfig } from '../theme';
import { Space } from '../layout';

export interface ModalProps {
  open: boolean;
  title: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  onCancel: () => void;
  onOk?: () => void;
  maskClosable?: boolean;
  keyboard?: boolean;
  confirmLoading?: boolean;
  okText?: React.ReactNode;
  cancelText?: React.ReactNode;
  width?: React.CSSProperties['width'];
  destroyOnClose?: boolean;
}
type Edge = 'left' | 'right' | 'top' | 'bottom';
function Layer({
  open,
  title,
  children,
  footer,
  onCancel,
  onOk,
  maskClosable = true,
  keyboard = true,
  confirmLoading = false,
  okText,
  cancelText,
  width = 520,
  destroyOnClose,
  edge,
}: ModalProps & { edge?: Edge }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const zh = useConfig().locale === 'zh-CN';
  useEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    const previous = document.activeElement;
    el.showModal();
    return () => {
      const restore = el.contains(document.activeElement);
      el.close();
      if (restore && previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [open]);
  if (!open && destroyOnClose) return null;
  return (
    <dialog
      className="ai-dialog"
      data-edge={edge}
      ref={ref}
      style={{ width: edge === 'top' || edge === 'bottom' ? '100%' : width }}
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (keyboard) onCancel();
      }}
      onClick={(e) => {
        if (maskClosable && e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="ai-dialog-sheet">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" aria-label={zh ? '关闭' : 'Close'} onClick={onCancel}>
            ×
          </button>
        </header>
        <div className="ai-dialog-body">{children}</div>
        {footer !== null && (
          <footer>
            {footer !== undefined ? (
              footer
            ) : (
              <Space>
                <Button onClick={onCancel} disabled={false}>
                  {cancelText ?? (zh ? '取消' : 'Cancel')}
                </Button>
                <Button type="primary" loading={confirmLoading} onClick={onOk}>
                  {okText ?? (zh ? '确定' : 'OK')}
                </Button>
              </Space>
            )}
          </footer>
        )}
      </div>
    </dialog>
  );
}
export function Modal(p: ModalProps) {
  return <Layer {...p} />;
}
export type DrawerProps = Omit<
  ModalProps,
  'onCancel' | 'onOk' | 'confirmLoading' | 'okText' | 'cancelText'
> & { placement?: Edge; onClose: () => void };
export function Drawer({
  placement = 'right',
  onClose,
  footer = null,
  width = 380,
  ...p
}: DrawerProps) {
  return <Layer {...p} edge={placement} onCancel={onClose} footer={footer} width={width} />;
}
