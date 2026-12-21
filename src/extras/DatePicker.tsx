import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
import { useFieldRef } from '../controls/field';
import { civilDay, checkBounds } from './date';
export interface DatePickerProps
  extends Omit<
    ComponentPropsWithoutRef<'input'>,
    | 'type'
    | 'children'
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'min'
    | 'max'
    | 'multiple'
    | 'step'
  > {
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  min?: string;
  max?: string;
}
export interface TimePickerProps extends DatePickerProps {
  showSecond?: boolean;
}
function time(value: string, seconds: boolean) {
  if (
    !(seconds ? /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/ : /^([01]\d|2[0-3]):[0-5]\d$/).test(value)
  )
    throw new RangeError('Expected a 24-hour time');
}
function picker(type: 'date' | 'time') {
  const Single = forwardRef<HTMLInputElement, TimePickerProps>(
    (
      {
        value,
        defaultValue = null,
        onChange,
        disabled,
        min,
        max,
        className,
        showSecond = false,
        readOnly,
        ...p
      },
      ref,
    ) => {
      const cfg = useConfig();
      const lock = disabled ?? cfg.disabled;
      const [current, set, reset] = useControllableState({
        value,
        defaultValue,
        onChange: (next) => onChange?.(next),
      });
      const node = useFieldRef(ref, (input) => {
        reset();
        if (value !== undefined) input.value = value ?? '';
      });
      if (type === 'date') {
        checkBounds(min, max);
        if (current != null) civilDay(current);
      } else {
        for (const v of [current, min, max]) if (v != null) time(v, showSecond);
      }
      return (
        <input
          {...p}
          ref={node}
          type={type}
          min={min ?? (type === 'date' ? '0001-01-01' : undefined)}
          max={max ?? (type === 'date' ? '9999-12-31' : undefined)}
          step={type === 'time' ? (showSecond ? 1 : 60) : 1}
          className={cx('ai-picker', className)}
          value={current ?? ''}
          disabled={lock}
          readOnly={readOnly}
          onChange={(e) => {
            if (lock || readOnly) return;
            const raw = e.currentTarget.value;
            if (
              type === 'date' &&
              raw &&
              (raw.length !== 10 ||
                e.currentTarget.validity.rangeOverflow ||
                e.currentTarget.validity.rangeUnderflow)
            )
              return;
            if (type === 'time' && raw && !e.currentTarget.validity.valid) return;
            set(raw || null);
          }}
        />
      );
    },
  );
  Single.displayName = type === 'date' ? 'DatePicker' : 'TimePicker';
  return Single;
}
export const TimePicker = picker('time');
const DateInput: ForwardRefExoticComponent<DatePickerProps & RefAttributes<HTMLInputElement>> =
  picker('date');
export type DateRange = readonly [string | null, string | null];
export interface RangePickerProps
  extends Omit<
    ComponentPropsWithoutRef<'fieldset'>,
    'defaultValue' | 'onChange' | 'children' | 'name'
  > {
  value?: DateRange;
  defaultValue?: DateRange;
  onChange?: (next: DateRange) => void;
  names?: readonly [string, string];
  labels?: readonly [string, string];
  legend?: ReactNode;
  min?: string;
  max?: string;
  required?: boolean;
}
export const RangePicker = forwardRef<HTMLFieldSetElement, RangePickerProps>(function RangePicker(
  {
    value,
    defaultValue = [null, null],
    onChange,
    disabled,
    names,
    labels,
    legend,
    min,
    max,
    required,
    className,
    form,
    ...p
  },
  ref,
) {
  const cfg = useConfig();
  const en = cfg.locale === 'en-US';
  const lock = disabled ?? cfg.disabled;
  const [[start, end], set, reset] = useControllableState<DateRange>({
    value,
    defaultValue,
    onChange: (next) => onChange?.(next),
  });
  const group = useFieldRef(ref, reset);
  checkBounds(min, max);
  if (start && end && start > end) throw new RangeError('Start must not follow end');
  const lower = start && (!min || start > min) ? start : min;
  const upper = end && (!max || end < max) ? end : max;
  return (
    <fieldset
      {...p}
      form={form}
      className={cx('ai-date-range', className)}
      ref={group}
      disabled={lock}
    >
      <legend>{legend ?? (en ? 'Date range' : '日期范围')}</legend>
      <DateInput
        form={form}
        disabled={lock}
        aria-label={labels?.[0] ?? (en ? 'Start date' : '开始日期')}
        name={names?.[0]}
        min={min}
        max={upper}
        required={required}
        value={start}
        onChange={(s) => set([s, end])}
      />
      <span aria-hidden>–</span>
      <DateInput
        form={form}
        disabled={lock}
        aria-label={labels?.[1] ?? (en ? 'End date' : '结束日期')}
        name={names?.[1]}
        min={lower}
        max={max}
        required={required}
        value={end}
        onChange={(e) => set([start, e])}
      />
    </fieldset>
  );
});
export const DatePicker = Object.assign(DateInput, { RangePicker });
