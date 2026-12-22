import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';

type Options = {
  min?: number;
  max?: number;
  step?: number;
  formatValue?: (value: number) => string;
  reverse?: boolean;
  vertical?: boolean;
  /** Disable keyboard adjustment without disabling pointer input. Defaults to true. */
  keyboard?: boolean;
};
type Pair = [number, number];
export type SliderSingleProps = Options &
  Omit<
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
    range?: false;
    value?: number;
    defaultValue?: number;
    onChange?: (value: number) => void;
    onChangeComplete?: (value: number) => void;
  };
export type SliderRangeProps = Options &
  Omit<React.ComponentPropsWithoutRef<'span'>, 'defaultValue' | 'children' | 'onChange'> & {
    /** Two thumbs in stable lower-to-upper order. They may meet but never cross. */
    range: true;
    value?: readonly [number, number];
    defaultValue?: readonly [number, number];
    disabled?: boolean;
    /** Both inputs submit under this name, lower bound first. */
    name?: string;
    form?: string;
    /** Accessible names for the lower and upper thumbs, respectively. */
    ariaLabelForHandle?: readonly [string, string];
    onChange?: (value: [number, number]) => void;
    /** Last proposed pair on release or blur, even when controlled. */
    onChangeComplete?: (value: [number, number]) => void;
  };
export type SliderProps = SliderSingleProps | SliderRangeProps;

const adjustment = /^(Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown)$/;

function createScale(min: number, max: number, step: number) {
  const last = Math.floor(Number(((max - min) / step).toPrecision(14)));
  if (
    ![min, max, step].every(Number.isFinite) ||
    max <= min ||
    step <= 0 ||
    !Number.isSafeInteger(last)
  )
    throw new RangeError(
      'Slider requires finite bounds, min < max and a positive, representable step',
    );
  const index = (n: number) =>
    Math.min(
      last,
      Math.max(
        0,
        Math.round(Number((((Number.isFinite(n) ? n : min) - min) / step).toPrecision(14))),
      ),
    );
  const at = (i: number) =>
    Math.min(max, Math.max(min, Number((min + step * i).toPrecision(14))));
  return { last, index, at, snap: (n: number) => at(index(n)) };
}

const SingleSlider = React.forwardRef<HTMLInputElement, SliderSingleProps>(function SingleSlider(
  {
    range: _range,
    keyboard = true,
    onKeyDown,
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
  const { snap } = createScale(min, max, step);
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
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!keyboard && adjustment.test(e.key)) e.preventDefault();
      }}
      onKeyUp={(e) => {
        onKeyUp?.(e);
        if (adjustment.test(e.key)) finish();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        finish();
      }}
    />
  );
});

type Handle = 0 | 1;
type Drag = { pointer: number; handle: Handle | null; offset: number };

const RangeSlider = React.forwardRef<HTMLInputElement, SliderRangeProps>(function RangeSlider(
  {
    range: _range,
    min = 0,
    max = 100,
    step = 1,
    defaultValue,
    value,
    onChange,
    onChangeComplete,
    keyboard = true,
    formatValue,
    ariaLabelForHandle,
    name,
    form,
    vertical,
    reverse,
    disabled,
    className,
    style,
    tabIndex,
    autoFocus,
    onPointerDown,
    onPointerMove,
    onPointerCancel,
    onPointerUp,
    onLostPointerCapture,
    onKeyDown,
    onKeyUp,
    onBlur,
    ...props
  },
  forwarded,
) {
  const { last, index, at, snap } = createScale(min, max, step);
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  // An increasing physical coordinate points right or down.
  const flipped = (vertical || (props.dir ?? config.direction) === 'rtl') !== !!reverse;
  function normalize(pair: readonly [number, number]): Pair {
    if (!Array.isArray(pair) || pair.length !== 2)
      throw new TypeError('Slider range requires two values');
    const a = snap(pair[0]),
      b = snap(pair[1]);
    return a <= b ? [a, b] : [b, a];
  }
  const initial = React.useRef(normalize(defaultValue ?? [min, min]));
  const [raw, request, reset] = useControllableState<readonly [number, number]>({
    value,
    defaultValue: initial.current,
    onChange: (next) => onChange?.([...next]),
  });
  const current = normalize(raw);
  const pending = React.useRef<Pair | null>(null);
  const drag = React.useRef<Drag | null>(null);
  const rail = React.useRef<HTMLSpanElement>(null);
  function cancel() {
    pending.current = null;
    drag.current = null;
  }
  const upper = React.useRef<HTMLInputElement>(null);
  const lower = useFieldRef(forwarded, () => {
    cancel();
    reset();
    // The form reset algorithm changes both native values without firing input.
    const baseline = normalize(value ?? initial.current);
    if (lower.current && upper.current) {
      lower.current.max = String(baseline[1]);
      upper.current.min = String(baseline[0]);
      lower.current.value = String(baseline[0]);
      upper.current.value = String(baseline[1]);
    }
  });
  React.useEffect(cancel, [min, max, step, blocked, flipped, vertical]);
  function finish() {
    const result = pending.current;
    cancel();
    if (!blocked && result) onChangeComplete?.([...result]);
  }
  function move(handle: Handle, n: number) {
    if (blocked) return;
    const pair: Pair = [...current];
    pair[handle] = handle === 0 ? Math.min(snap(n), pair[1]) : Math.max(snap(n), pair[0]);
    const previous = pending.current ?? current;
    if (previous[0] === pair[0] && previous[1] === pair[1]) return;
    pending.current = pair;
    request(pair);
  }
  function adjust(handle: Handle, key: string) {
    const direction = flipped ? -1 : 1;
    const page = Math.max(1, Math.ceil(last / 10));
    const delta: Record<string, number> = {
      Home: -last,
      End: last,
      PageDown: -page,
      PageUp: page,
      ArrowRight: vertical ? 1 : direction,
      ArrowLeft: vertical ? -1 : -direction,
      ArrowDown: vertical ? direction : -1,
      ArrowUp: vertical ? -direction : 1,
    };
    const next = Math.min(last, Math.max(0, index(current[handle]) + delta[key]));
    move(handle, at(next));
  }

  function position(e: React.PointerEvent) {
    const box = rail.current!.getBoundingClientRect();
    const length = vertical ? box.height : box.width;
    if (!length || !last) return null;
    const ratio = vertical ? (e.clientY - box.top) / length : (e.clientX - box.left) / length;
    return (flipped ? 1 - ratio : ratio) * last;
  }
  function dragTo(point: number) {
    const active = drag.current!;
    const i = Math.max(0, Math.min(last, Math.round(point - active.offset)));
    if (active.handle === null) {
      // Overlapping thumbs share a hit target. Let the drag direction break the tie.
      if (i === index(current[0])) return;
      active.handle = i < index(current[0]) ? 0 : 1;
    }
    const input = active.handle === 0 ? lower.current : upper.current;
    if (input && input.ownerDocument.activeElement !== input)
      input.focus({ preventScroll: true });
    move(active.handle, at(i));
  }

  const labels =
    ariaLabelForHandle ?? (config.locale === 'zh-CN' ? ['下限', '上限'] : ['Minimum', 'Maximum']);
  function percent(n: number) {
    const ratio = last ? index(n) / last : 0;
    return 100 * (flipped ? 1 - ratio : ratio);
  }
  const a = percent(current[0]),
    b = percent(current[1]);
  const start = Math.min(a, b) + '%',
    extent = Math.abs(a - b) + '%';
  return (
    <span
      {...props}
      role="group"
      className={cx('ai-slider-range', className)}
      style={style}
      data-vertical={vertical || undefined}
      data-disabled={blocked || undefined}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (
          blocked ||
          e.defaultPrevented ||
          drag.current ||
          e.button !== 0 ||
          e.isPrimary === false
        )
          return;
        const point = position(e);
        if (point === null) return;
        e.preventDefault();
        if (pending.current) finish();
        const low = index(current[0]),
          high = index(current[1]);
        const target = e.target === lower.current ? 0 : e.target === upper.current ? 1 : null;
        const nearest = point <= (low + high) / 2 ? 0 : 1;
        const handle = target !== null && low === high ? null : nearest;
        drag.current = {
          pointer: e.pointerId,
          handle,
          offset: target === null ? 0 : point - index(current[nearest]),
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (handle === null) (e.target as HTMLInputElement).focus({ preventScroll: true });
        dragTo(point);
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (!drag.current || e.pointerId !== drag.current.pointer || e.defaultPrevented) return;
        const point = position(e);
        if (point !== null) dragTo(point);
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        if (drag.current?.pointer === e.pointerId) finish();
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e);
        if (drag.current?.pointer === e.pointerId) finish();
      }}
      onPointerCancel={(e) => {
        if (drag.current?.pointer === e.pointerId) cancel();
        onPointerCancel?.(e);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || !adjustment.test(e.key)) return;
        e.preventDefault();
        if (keyboard && !blocked && !drag.current)
          adjust(e.target === upper.current ? 1 : 0, e.key);
      }}
      onKeyUp={(e) => {
        onKeyUp?.(e);
        if (!drag.current && adjustment.test(e.key)) finish();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        if (!drag.current || !e.currentTarget.contains(e.relatedTarget)) finish();
      }}
    >
      <span ref={rail} className="ai-slider-rail">
        <span
          className="ai-slider-fill"
          style={vertical ? { top: start, height: extent } : { left: start, width: extent }}
        />
        {([0, 1] as const).map((handle) => {
          const n = current[handle];
          const offset = percent(n) + '%';
          return (
            <span
              key={handle}
              className="ai-slider-handle"
              style={vertical ? { top: offset } : { left: offset }}
            >
              <input
                type="range"
                ref={handle === 0 ? lower : upper}
                disabled={blocked}
                name={name}
                form={form}
                tabIndex={tabIndex}
                autoFocus={handle === 0 && autoFocus}
                min={handle === 0 ? min : current[0]}
                max={handle === 0 ? current[1] : at(last)}
                step={step}
                value={n}
                aria-label={labels[handle]}
                aria-describedby={props['aria-describedby']}
                aria-orientation={vertical ? 'vertical' : 'horizontal'}
                aria-valuetext={formatValue?.(n)}
                onChange={(e) => move(handle, e.currentTarget.valueAsNumber)}
              />
            </span>
          );
        })}
      </span>
    </span>
  );
});

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  function Slider(props, ref) {
    return props.range ? (
      <RangeSlider {...props} ref={ref} />
    ) : (
      <SingleSlider {...props} ref={ref} />
    );
  },
) as {
  (props: SliderRangeProps & React.RefAttributes<HTMLInputElement>): React.ReactElement | null;
  (props: SliderSingleProps & React.RefAttributes<HTMLInputElement>): React.ReactElement | null;
};
