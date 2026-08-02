import {
  useRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type PointerEvent,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
export interface SplitterProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onResize' | 'defaultValue'> {
  label: string;
  children: readonly [ReactNode, ReactNode];
  layout?: 'horizontal' | 'vertical';
  size?: number;
  defaultSize?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onResize?: (percent: number) => void;
  onResizeEnd?: (percent: number) => void;
}
export function Splitter({
  label,
  layout = 'horizontal',
  children,
  size,
  defaultSize = 50,
  min = 10,
  max = 90,
  step = 5,
  disabled,
  onResize,
  onResizeEnd,
  className,
  ...p
}: SplitterProps) {
  const cfg = useConfig();
  const locked = disabled ?? cfg.disabled;
  const vertical = layout === 'vertical';
  const sign = !vertical && cfg.direction === 'rtl' ? -1 : 1;
  const id = useId();
  const [raw, set] = useControllableState({
    value: size,
    defaultValue: defaultSize,
    onChange: (n) => onResize?.(n),
  });
  const drag = useRef<{
    id: number;
    start: number;
    basis: number;
    available: number;
    latest: number;
  } | null>(null);
  if (
    ![min, max, raw, step].every(Number.isFinite) ||
    min < 0 ||
    max > 100 ||
    min > max ||
    step <= 0
  )
    throw new RangeError('Expected 0 ≤ min ≤ max ≤ 100 and a positive step');
  function clamp(n: number) {
    return Math.min(max, Math.max(min, n));
  }
  const value = clamp(raw);
  function coordinate(e: PointerEvent) {
    return vertical ? e.clientY : e.clientX;
  }
  function end(e: PointerEvent) {
    const state = drag.current;
    if (!state || state.id !== e.pointerId) return;
    drag.current = null;
    if (!locked) onResizeEnd?.(state.latest);
  }
  return (
    <div {...p} className={cx('ai-splitter', className)} data-layout={layout}>
      <div className="ai-splitter-pane" id={id} style={{ flexGrow: value }}>
        {children[0]}
      </div>
      <div
        role="separator"
        className="ai-splitter-bar"
        tabIndex={locked ? -1 : 0}
        aria-disabled={locked}
        aria-label={label}
        aria-controls={id}
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={Number(value.toFixed(2)) + '%'}
        onPointerDown={(e) => {
          if (locked || drag.current || e.button !== 0) return;
          const bar = e.currentTarget,
            axis = vertical ? 'height' : 'width';
          const available =
            bar.parentElement!.getBoundingClientRect()[axis] - bar.getBoundingClientRect()[axis];
          if (available <= 0) return;
          bar.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            start: coordinate(e),
            basis: value,
            available,
            latest: value,
          };
        }}
        onPointerMove={(e) => {
          const state = drag.current;
          if (!state || state.id !== e.pointerId || locked) return;
          const next = clamp(
            state.basis + (sign * (coordinate(e) - state.start) * 100) / state.available,
          );
          if (next === state.latest) return;
          state.latest = next;
          set(next);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onKeyDown={(e) => {
          if (locked || drag.current || e.altKey || e.metaKey || e.ctrlKey) return;
          const more = vertical ? 'ArrowDown' : 'ArrowRight',
            less = vertical ? 'ArrowUp' : 'ArrowLeft';
          const n =
            e.key === 'Home'
              ? min
              : e.key === 'End'
                ? max
                : e.key === more
                  ? value + step * sign
                  : e.key === less
                    ? value - step * sign
                    : null;
          if (n === null) return;
          e.preventDefault();
          const next = clamp(n);
          if (next !== value) {
            set(next);
            onResizeEnd?.(next);
          }
        }}
      />
      <div className="ai-splitter-pane" style={{ flexGrow: 100 - value }}>
        {children[1]}
      </div>
    </div>
  );
}
