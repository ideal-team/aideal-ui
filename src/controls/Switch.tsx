import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';

export type SwitchProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'type' | 'size' | 'role' | 'aria-checked' | 'onChange' | 'defaultValue'
> & {
  loading?: boolean;
  size?: 'small' | 'middle' | 'large';
  checkedChildren?: React.ReactNode;
  unCheckedChildren?: React.ReactNode;
  onChange?: (checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => void;
};

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    children,
    checked,
    defaultChecked = false,
    loading = false,
    disabled,
    size,
    dir,
    checkedChildren,
    unCheckedChildren,
    className,
    style,
    onChange,
    onKeyDown,
    ...attrs
  },
  forwarded,
) {
  const config = useConfig();
  const generated = React.useId();
  const id = attrs.id ?? generated;
  const direction = dir ?? config.direction;
  const blocked = loading || (disabled ?? config.disabled);
  const [selected, request, reset] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
  });
  const initial = React.useRef(defaultChecked);
  const ref = useFieldRef(forwarded, (node) => {
    reset();
    node.checked = checked ?? initial.current;
  });
  return (
    <span
      dir={direction}
      className={cx('ai-switch', className)}
      data-size={size ?? config.size}
      data-disabled={blocked || undefined}
      data-loading={loading || undefined}
      style={style}
    >
      <input
        {...attrs}
        id={id}
        type="checkbox"
        role="switch"
        checked={selected}
        disabled={blocked}
        aria-busy={loading || undefined}
        ref={ref}
        onChange={(event) => {
          if (blocked || attrs.readOnly) return;
          const next = event.currentTarget.checked;
          request(next);
          onChange?.(next, event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            event.defaultPrevented ||
            blocked ||
            attrs.readOnly ||
            event.altKey ||
            event.metaKey ||
            event.ctrlKey
          )
            return;
          const key = event.key;
          if (key !== 'Enter' && key !== 'ArrowLeft' && key !== 'ArrowRight') return;
          event.preventDefault();
          if (event.repeat) return;
          const rightMeansOn = direction !== 'rtl';
          const next = key === 'Enter' ? !selected : (key === 'ArrowRight') === rightMeansOn;
          if (next !== selected) event.currentTarget.click();
        }}
      />
      <span className="ai-switch-track" aria-hidden="true">
        <span className="ai-switch-knob" />
        <span className="ai-switch-text">{selected ? checkedChildren : unCheckedChildren}</span>
      </span>
      {children != null && <label htmlFor={id}>{children}</label>}
    </span>
  );
});
