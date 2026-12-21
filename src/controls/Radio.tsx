import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { choice, type ChoiceGroupProps, type ChoiceValue } from './choice';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';

export type RadioProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'type' | 'size' | 'defaultValue' | 'readOnly'
> & {
  size?: 'small' | 'middle' | 'large';
  optionType?: 'default' | 'button';
};

const RadioControl = React.forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { checked, defaultChecked, size, disabled, optionType, children, style, className, ...props },
  forwarded,
) {
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const initial = React.useRef(defaultChecked);
  const ref = useFieldRef(forwarded, (node) => {
    if (checked !== undefined) node.checked = checked;
  });
  // A stand-alone uncontrolled radio must follow native same-name deselection.
  const state = checked === undefined ? { defaultChecked: initial.current } : { checked };
  return (
    <label
      className={cx('ai-choice', optionType === 'button' && 'ai-radio-button', className)}
      style={style}
      data-disabled={blocked || undefined}
      data-size={size ?? config.size}
    >
      <input {...props} {...state} type="radio" disabled={blocked} ref={ref} />
      {children}
    </label>
  );
});

export type RadioGroupProps<T extends ChoiceValue = ChoiceValue> = ChoiceGroupProps<T> & {
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (next: T) => void;
  required?: boolean;
  optionType?: RadioProps['optionType'];
};

export function RadioGroup<T extends ChoiceValue>({
  options,
  defaultValue = null,
  value,
  onChange,
  className,
  disabled,
  size,
  form,
  name,
  legend,
  vertical,
  required,
  optionType,
  ...attrs
}: RadioGroupProps<T>) {
  const generated = React.useId();
  const labelId = generated + '-legend';
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const [selected, request, reset] = useControllableState<T | null>({
    value,
    defaultValue,
    onChange: (next) => {
      if (next !== null) onChange?.(next);
    },
  });
  const ref = useFieldRef<HTMLFieldSetElement>(null, reset);
  return (
    <fieldset
      {...attrs}
      role="radiogroup"
      aria-labelledby={
        attrs['aria-labelledby'] ?? (legend != null && !attrs['aria-label'] ? labelId : undefined)
      }
      aria-required={required}
      form={form}
      disabled={blocked}
      ref={ref}
      className={cx('ai-options', className)}
      data-vertical={vertical || undefined}
    >
      {legend != null && <legend id={labelId}>{legend}</legend>}
      {options.map(choice).map(({ value: item, label, disabled: locked, ...option }) => (
        <RadioControl
          {...option}
          size={size}
          optionType={optionType}
          disabled={blocked || locked === true}
          required={required || option.required}
          key={typeof item + ':' + item}
          name={name || generated}
          form={form}
          value={item}
          checked={selected === item}
          onChange={(event) => {
            if (event.currentTarget.checked) request(item);
          }}
        >
          {label}
        </RadioControl>
      ))}
    </fieldset>
  );
}

export const Radio = Object.assign(RadioControl, { Group: RadioGroup });
