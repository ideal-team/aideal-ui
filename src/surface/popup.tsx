import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../button';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
export type Placement = 'top' | 'bottom' | 'left' | 'right';
export function floatingPosition(
  anchor: DOMRect,
  panel: DOMRect,
  width: number,
  height: number,
  side: Placement,
) {
  const gap = 8;
  const room = {
    top: anchor.top,
    bottom: height - anchor.bottom,
    left: anchor.left,
    right: width - anchor.right,
  };
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
  const need = side === 'left' || side === 'right' ? panel.width : panel.height;
  const dir =
    room[side] < need + gap * 2 && room[opposite[side]] > room[side] ? opposite[side] : side;
  let left = anchor.left + (anchor.width - panel.width) / 2;
  let top = anchor.top + (anchor.height - panel.height) / 2;
  if (dir === 'left') left = anchor.left - panel.width - gap;
  if (dir === 'right') left = anchor.right + gap;
  if (dir === 'top') top = anchor.top - panel.height - gap;
  if (dir === 'bottom') top = anchor.bottom + gap;
  return {
    left: Math.max(gap, Math.min(width - panel.width - gap, left)),
    top: Math.max(gap, Math.min(height - panel.height - gap, top)),
  };
}
export interface TriggerProps {
  children: React.ReactNode;
  content: React.ReactNode;
  placement?: Placement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (value: boolean) => void;
  disabled?: boolean;
  hint?: boolean;
}
export function Trigger({
  children,
  content,
  placement = 'bottom',
  open,
  defaultOpen = false,
  onOpenChange,
  disabled,
  hint,
}: TriggerProps) {
  const [shown, request] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const anchor = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null),
    root = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<React.CSSProperties>({});
  const id = useId();
  const visible = shown && !disabled;
  const escape = () => {
    request(false);
    if (!hint) anchor.current?.focus();
  };
  useEffect(() => {
    const el = panel.current,
      btn = anchor.current;
    if (!visible || !el || !btn) return;
    if (typeof el.showPopover === 'function') el.showPopover();
    const place = () =>
      setPos(
        floatingPosition(
          btn.getBoundingClientRect(),
          el.getBoundingClientRect(),
          window.innerWidth,
          window.innerHeight,
          placement,
        ),
      );
    place();
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) request(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        escape();
      }
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    ro?.observe(btn);
    ro?.observe(el);
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', key);
    };
  }, [visible, placement, request]);
  return (
    <div
      ref={root}
      className="ai-trigger"
      onMouseEnter={() => hint && !disabled && request(true)}
      onMouseLeave={() => hint && document.activeElement !== anchor.current && request(false)}
    >
      <button
        type="button"
        ref={anchor}
        disabled={disabled}
        aria-describedby={hint && visible ? id : undefined}
        aria-expanded={hint ? undefined : visible}
        aria-controls={!hint && visible ? id : undefined}
        onFocus={() => hint && request(true)}
        onBlur={() => hint && request(false)}
        onClick={() => !hint && request(!visible)}
      >
        {children}
      </button>
      {visible && (
        <div
          {...({ popover: 'manual' } as React.HTMLAttributes<HTMLDivElement>)}
          style={pos}
          className="ai-popup"
          id={id}
          ref={panel}
          role={hint ? 'tooltip' : undefined}
        >
          {content}
        </div>
      )}
    </div>
  );
}
export function Tooltip({
  title,
  ...p
}: Omit<TriggerProps, 'content' | 'hint'> & { title: React.ReactNode }) {
  return <Trigger {...p} content={title} hint placement={p.placement ?? 'top'} />;
}
export function Popover({
  title,
  content,
  ...p
}: Omit<TriggerProps, 'hint'> & { title?: React.ReactNode }) {
  return (
    <Trigger
      {...p}
      content={
        <>
          {title && <strong>{title}</strong>}
          {content}
        </>
      }
    />
  );
}
type ActionProps = Omit<TriggerProps, 'content' | 'hint'>;
export function Dropdown({
  items,
  onSelect,
  ...p
}: ActionProps & {
  items: { key: string; label: React.ReactNode; disabled?: boolean }[];
  onSelect: (key: string) => void;
}) {
  const [open, set] = useControllableState({
    value: p.open,
    defaultValue: p.defaultOpen ?? false,
    onChange: p.onOpenChange,
  });
  return (
    <Trigger
      {...p}
      open={open}
      onOpenChange={set}
      content={
        <div className="ai-actions">
          {items.map((x) => (
            <button
              type="button"
              key={x.key}
              disabled={x.disabled}
              onClick={() => {
                set(false);
                onSelect(x.key);
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
      }
    />
  );
}
export function Popconfirm({
  title,
  onConfirm,
  onCancel,
  ...p
}: ActionProps & { title: React.ReactNode; onConfirm: () => void; onCancel?: () => void }) {
  const [open, set] = useControllableState({
    value: p.open,
    defaultValue: p.defaultOpen ?? false,
    onChange: p.onOpenChange,
  });
  const zh = useConfig().locale === 'zh-CN';
  return (
    <Popover
      {...p}
      open={open}
      onOpenChange={set}
      title={title}
      content={
        <div className="ai-actions">
          <Button
            size="small"
            onClick={() => {
              set(false);
              onCancel?.();
            }}
          >
            {zh ? '取消' : 'Cancel'}
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={() => {
              set(false);
              onConfirm();
            }}
          >
            {zh ? '确认' : 'Confirm'}
          </Button>
        </div>
      }
    />
  );
}
