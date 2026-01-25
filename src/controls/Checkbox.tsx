import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from './useControllableState';
import { useFieldRef, useClientLayoutEffect } from './field';
import { choice, type ChoiceGroupProps, type ChoiceValue } from './choice';

export type CheckboxProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'size' | 'type' | 'defaultValue'
> & {
  size?: 'small' | 'middle' | 'large';
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

const CheckboxControl = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    children,
    className,
    style,
    indeterminate = false,
    onChange,
    checked,
    defaultChecked = false,
    onCheckedChange,
    size,
    disabled,
    ...attrs
  },
  forwarded,
) {
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const [selected, request, reset] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange: (next) => onCheckedChange?.(next),
  });
  const initial = React.useRef(defaultChecked);
  const ref = useFieldRef(forwarded, (node) => {
    reset();
    node.checked = checked ?? initial.current;
    node.indeterminate = indeterminate;
  });
  useClientLayoutEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [ref, indeterminate]);
  return (
    <label
      className={cx('ai-choice', className)}
      style={style}
      data-size={size ?? config.size}
      data-disabled={blocked || undefined}
    >
      <input
        {...attrs}
        ref={ref}
        type="checkbox"
        checked={selected}
        disabled={blocked}
        onChange={(event) => {
          // Clicking clears this DOM-only property even when a parent rejects the edit.
          event.currentTarget.indeterminate = indeterminate;
          if (blocked || attrs.readOnly) return;
          request(event.currentTarget.checked);
          onChange?.(event);
        }}
      />
      {children}
    </label>
  );
});

export type CheckboxGroupProps<T extends ChoiceValue = ChoiceValue> = ChoiceGroupProps<T> & {
  value?: readonly T[];
  defaultValue?: readonly T[];
  onChange?: (next: T[]) => void;
};

export function CheckboxGroup<T extends ChoiceValue>({
  options,
  value,
  defaultValue = [],
  legend,
  vertical,
  className,
  name,
  form,
  disabled,
  onChange,
  size,
  ...attrs
}: CheckboxGroupProps<T>) {
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const [values, request, reset] = useControllableState<readonly T[]>({
    value,
    defaultValue,
    onChange: (next) => onChange?.([...next]),
  });
  const ref = useFieldRef<HTMLFieldSetElement>(null, reset);
  const selected = new Set(values);
  return (
    <fieldset
      {...attrs}
      ref={ref}
      disabled={blocked}
      form={form}
      className={cx('ai-options', className)}
      data-vertical={vertical || undefined}
    >
      {legend != null && <legend>{legend}</legend>}
      {options.map(choice).map(({ value: item, label, disabled: locked, ...option }) => (
        <CheckboxControl
          {...option}
          key={typeof item + ':' + item}
          value={item}
          name={name}
          form={form}
          size={size}
          disabled={blocked || locked === true}
          checked={selected.has(item)}
          onCheckedChange={(active) => {
            const next = new Set(values);
            if (active) next.add(item);
            else next.delete(item);
            request([...next]);
          }}
        >
          {label}
        </CheckboxControl>
      ))}
    </fieldset>
  );
}

export const Checkbox = Object.assign(CheckboxControl, {
  Group: CheckboxGroup,
});
