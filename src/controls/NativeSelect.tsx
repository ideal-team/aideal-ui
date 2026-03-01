import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';
import type { ChoiceValue } from './choice';
export interface NativeOption<T extends ChoiceValue> {
  value: T;
  label: string;
  disabled?: boolean;
  formValue?: string;
}
export type NativeSelectProps<T extends ChoiceValue = ChoiceValue> = Omit<
  React.ComponentPropsWithoutRef<'select'>,
  'children' | 'value' | 'defaultValue' | 'multiple' | 'onChange' | 'size'
> & {
  options: readonly NativeOption<T>[];
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (value: T | null) => void;
  placeholder?: string;
  allowClear?: boolean;
  inputRef?: React.Ref<HTMLSelectElement>;
};

export function NativeSelect<T extends ChoiceValue>({
  options,
  value,
  defaultValue = null,
  onChange,
  placeholder,
  allowClear,
  disabled,
  inputRef,
  className,
  ...props
}: NativeSelectProps<T>) {
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const codes = new Map<T, string>();
  const lookup = new Map<string, NativeOption<T>>();
  for (const option of options) {
    const code = option.formValue ?? String(option.value);
    if (code === '' || lookup.has(code) || codes.has(option.value))
      throw Error('NativeSelect requires unique values and unique nonempty formValue strings');
    codes.set(option.value, code);
    lookup.set(code, option);
  }
  const encode = (v: T | null) => (v === null ? '' : (codes.get(v) ?? ''));
  const initial = React.useRef(defaultValue);
  const [selected, request, reset] = useControllableState<T | null>({
    value,
    defaultValue,
    onChange: (next) => onChange?.(next),
  });
  const ref = useFieldRef<HTMLSelectElement>(null, (node) => {
    reset();
    node.value = encode(value === undefined ? initial.current : value);
  });
  React.useImperativeHandle(inputRef, () => ref.current!, [ref]);
  return (
    <select
      {...props}
      className={cx('ai-native-select', className)}
      ref={ref}
      value={encode(selected)}
      disabled={blocked}
      onChange={(e) => {
        if (blocked) return;
        const code = e.currentTarget.value;
        if (!code && allowClear) {
          request(null);
          return;
        }
        const option = lookup.get(code);
        if (option && !option.disabled) request(option.value);
      }}
    >
      <option value="" disabled={!allowClear}>
        {placeholder ?? (config.locale === 'zh-CN' ? '请选择' : 'Choose an option')}
      </option>
      {Array.from(lookup, ([key, option]) => (
        <option key={key} value={key} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
