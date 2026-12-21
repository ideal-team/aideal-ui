import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';

export type SliderProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  | 'type'
  | 'defaultValue'
  | 'value'
  | 'min'
  | 'max'
  | 'step'
  | 'onChange'
  | 'children'
  | 'readOnly'
  | 'size'
> & {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (value: number) => void;
  onChangeComplete?: (value: number) => void;
  formatValue?: (value: number) => string;
  reverse?: boolean;
  vertical?: boolean;
};
export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    value,
    defaultValue,
    min = 0,
    max = 100,
    step = 1,
    onChange,
    onChangeComplete,
    formatValue,
    disabled,
    className,
    style,
    reverse,
    vertical,
    onPointerUp,
    onPointerCancel,
    onBlur,
    onKeyUp,
    onPointerDown,
    onLostPointerCapture,
    ...props
  },
  forwarded,
) {
  if (
    ![min, max, step].every(Number.isFinite) ||
    max <= min ||
    step <= 0 ||
    !Number.isSafeInteger(Math.floor((max - min) / step))
  )
    throw new RangeError(
      'Slider requires finite bounds, min < max and a positive, representable step',
    );
  const snap = (n: number) => {
    const last = Math.floor(Number(((max - min) / step).toPrecision(14)));
    const i = Math.min(
      last,
      Math.max(0, Math.round(((Number.isFinite(n) ? n : min) - min) / step)),
    );
    return Math.min(max, Math.max(min, Number((min + step * i).toPrecision(14))));
  };
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const initial = React.useRef(snap(defaultValue ?? min));
  const [raw, request, reset] = useControllableState({
    defaultValue: initial.current,
    value,
    onChange: (next) => onChange?.(next),
  });
  const current = snap(raw);
  const pending = React.useRef<number | null>(null);
  const ref = useFieldRef(forwarded, (node) => {
    pending.current = null;
    reset();
    node.value = String(snap(value ?? initial.current));
  });
  const finish = () => {
    const proposal = pending.current;
    pending.current = null;
    if (!blocked && proposal !== null) onChangeComplete?.(proposal);
  };
  React.useEffect(() => {
    pending.current = null;
  }, [blocked, min, max, step]);
  const rtl = vertical ? true : config.direction === 'rtl';
  return (
    <input
      {...props}
      type="range"
      ref={ref}
      min={min}
      max={max}
      step={step}
      disabled={blocked}
      value={current}
      aria-valuetext={formatValue?.(current) ?? props['aria-valuetext']}
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      className={cx('ai-slider', className)}
      style={{
        writingMode: vertical ? 'vertical-lr' : undefined,
        direction: rtl !== !!reverse ? 'rtl' : 'ltr',
        ...style,
      }}
      onChange={(e) => {
        if (blocked) return;
        const next = snap(e.currentTarget.valueAsNumber);
        pending.current = next;
        request(next);
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented && !blocked) e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        finish();
      }}
      onPointerCancel={(e) => {
        pending.current = null;
        onPointerCancel?.(e);
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e);
        finish();
      }}
      onKeyUp={(e) => {
        onKeyUp?.(e);
        if (/^(Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown)$/.test(e.key)) finish();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        finish();
      }}
    />
  );
});
