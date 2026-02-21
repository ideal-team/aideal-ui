import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useFieldRef, useClientLayoutEffect } from './field';
import { useControllableState } from './useControllableState';

export type InputOTPProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  | 'type'
  | 'onChange'
  | 'inputMode'
  | 'pattern'
  | 'value'
  | 'defaultValue'
  | 'maxLength'
  | 'size'
  | 'children'
> & {
  value?: string;
  defaultValue?: string;
  length?: number;
  mask?: boolean;
  onChange?: (code: string) => void;
  onComplete?: (code: string) => void;
};
const digits = (text: string) => text.replace(/[^0-9]/g, '');

export const InputOTP = React.forwardRef<HTMLInputElement, InputOTPProps>(function InputOTP(
  {
    value,
    defaultValue = '',
    length = 6,
    mask = false,
    onChange,
    onComplete,
    disabled,
    className,
    onPaste,
    autoComplete = 'one-time-code',
    ...attrs
  },
  forwarded,
) {
  const config = useConfig();
  if (!Number.isSafeInteger(length) || length < 1)
    throw new RangeError('length must be a positive integer');
  const blocked = disabled ?? config.disabled;
  const initial = React.useRef(defaultValue);
  const caret = React.useRef<{ next: string; index: number } | null>(null);
  const normalize = (input: string) => digits(input).slice(0, length);
  const [raw, request, reset] = useControllableState<string>({
    value,
    defaultValue,
    onChange: (next) => {
      onChange?.(next);
      if (next.length === length) onComplete?.(next);
    },
  });
  const code = normalize(raw);
  const ref = useFieldRef(forwarded, (node) => {
    reset();
    caret.current = null;
    node.value = normalize(value ?? initial.current);
  });
  useClientLayoutEffect(() => {
    const point = caret.current;
    if (point?.next === code) ref.current?.setSelectionRange(point.index, point.index);
    caret.current = null;
  });
  return (
    <input
      {...attrs}
      ref={ref}
      className={cx('ai-otp', className)}
      dir="ltr"
      value={code}
      disabled={blocked}
      type={mask ? 'password' : 'text'}
      inputMode="numeric"
      pattern={'[0-9]{' + length + '}'}
      autoComplete={autoComplete}
      maxLength={length}
      size={length}
      onChange={(event) => {
        if (blocked || attrs.readOnly) return;
        caret.current = null;
        request(normalize(event.currentTarget.value));
      }}
      onPaste={(event) => {
        onPaste?.(event);
        if (event.defaultPrevented || blocked || attrs.readOnly) return;
        const input = event.currentTarget;
        const start = input.selectionStart ?? code.length;
        const end = input.selectionEnd ?? start;
        const insert = digits(event.clipboardData.getData('text')).slice(
          0,
          length - code.length + end - start,
        );
        event.preventDefault();
        if (!insert) return;
        const next = code.slice(0, start) + insert + code.slice(end);
        caret.current = { next, index: start + insert.length };
        request(next);
      }}
    />
  );
});
