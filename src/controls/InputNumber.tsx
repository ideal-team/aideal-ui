import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from './useControllableState';
import { useFieldRef } from './field';

export type InputNumberProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'step' | 'min' | 'max' | 'size' | 'onChange' | 'children'
> & {
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  onDraftChange?: (text: string) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  controls?: boolean;
  size?: 'small' | 'middle' | 'large';
};

const display = (n: number | null) => (n === null ? '' : String(n));
function parse(text: string) {
  if (text === '') return null;
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text)) return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
}

export const InputNumber = React.forwardRef<HTMLInputElement, InputNumberProps>(
  function InputNumber(
    {
      value,
      defaultValue = null,
      onChange,
      onDraftChange,
      step = 1,
      min,
      max,
      precision = 12,
      disabled,
      controls = true,
      size,
      className,
      style,
      onKeyDown,
      onBlur,
      ...attrs
    },
    forwarded,
  ) {
    const config = useConfig();
    const lower = min ?? -Infinity,
      upper = max ?? Infinity;
    if (
      [min, max, value, defaultValue].some((n) => n != null && !Number.isFinite(n)) ||
      !Number.isFinite(step) ||
      step <= 0 ||
      !(lower <= upper) ||
      !Number.isInteger(precision) ||
      precision < 0 ||
      precision > 12
    )
      throw new RangeError('Check min, max, step and precision');
    const blocked = disabled ?? config.disabled;
    const [number, request, reset] = useControllableState<number | null>({
      value,
      defaultValue,
      onChange: (n) => onChange?.(n),
    });
    const [draft, edit] = React.useState<{
      base: number | null;
      text: string;
    } | null>(null);
    const text = draft && Object.is(number, draft.base) ? draft.text : display(number);
    React.useEffect(() => {
      edit(null);
    }, [number]);
    const initial = React.useRef(defaultValue);
    const ref = useFieldRef(forwarded, (node) => {
      reset();
      edit(null);
      node.value = display(value === undefined ? initial.current : value);
    });
    function commit(delta = 0) {
      if (blocked || attrs.readOnly) return;
      const parsed = parse(text);
      edit(null);
      if (delta === 0 && (!draft || parsed === undefined)) return;
      if (parsed === null && delta === 0) {
        request(null);
        return;
      }
      const proposed = (parsed ?? number ?? 0) + delta;
      if (!Number.isFinite(proposed)) return;
      const rounded = Number(proposed.toFixed(precision));
      const next = Math.max(lower, Math.min(upper, rounded));
      request(next === 0 ? 0 : next);
    }
    const zh = config.locale === 'zh-CN';
    return (
      <span
        className={cx('ai-text-field', 'ai-number', className)}
        data-size={size ?? config.size}
        style={style}
        data-disabled={blocked || undefined}
      >
        <input
          {...attrs}
          ref={ref}
          disabled={blocked}
          type="text"
          role="spinbutton"
          inputMode="decimal"
          aria-valuenow={number ?? undefined}
          aria-valuemin={min}
          aria-valuemax={max}
          value={text}
          onChange={(e) => {
            if (blocked || attrs.readOnly) return;
            const next = e.currentTarget.value;
            edit({ base: number, text: next });
            onDraftChange?.(next);
          }}
          onBlur={(event) => {
            commit();
            onBlur?.(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (
              event.defaultPrevented ||
              blocked ||
              attrs.readOnly ||
              event.nativeEvent.isComposing ||
              event.keyCode === 229
            )
              return;
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              commit(event.key === 'ArrowUp' ? step : -step);
            } else if (event.key === 'Escape') {
              edit(null);
            } else if (event.key === 'Enter') {
              commit();
            }
          }}
        />
        {controls &&
          [-1, 1].map((direction) => (
            <button
              key={direction}
              type="button"
              className="ai-text-clear"
              tabIndex={-1}
              aria-label={direction < 0 ? (zh ? '减少' : 'Decrease') : zh ? '增加' : 'Increase'}
              disabled={blocked || attrs.readOnly}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                commit(direction * step);
                ref.current?.focus();
              }}
            >
              {direction < 0 ? '−' : '+'}
            </button>
          ))}
      </span>
    );
  },
);
