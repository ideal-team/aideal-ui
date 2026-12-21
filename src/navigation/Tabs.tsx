import { forwardRef, useId, useRef, useState, type ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
import { RadioGroup, type RadioGroupProps } from '../controls/Radio';
import { choice, type ChoiceValue } from '../controls/choice';

export interface TabItem {
  key: string;
  label: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}
export interface TabsProps {
  items: readonly TabItem[];
  activeKey?: string;
  defaultActiveKey?: string;
  onChange?: (key: string) => void;
  activation?: 'manual' | 'automatic';
  orientation?: 'horizontal' | 'vertical';
  destroyOnHidden?: boolean;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  {
    items,
    activeKey,
    defaultActiveKey,
    onChange,
    disabled,
    activation = 'manual',
    orientation = 'horizontal',
    label,
    className,
    destroyOnHidden = false,
  },
  ref,
) {
  const id = useId();
  const config = useConfig();
  const locked = disabled ?? config.disabled;
  const keys = items.filter((item) => !item.disabled).map((item) => item.key);
  const [value, change] = useControllableState<string | null>({
    value: activeKey,
    defaultValue: defaultActiveKey ?? keys[0] ?? null,
    onChange: (key) => {
      if (key !== null) onChange?.(key);
    },
  });
  const selected = value !== null && keys.includes(value) ? value : keys[0];
  const [focus, setFocus] = useState<string>();
  const stop = focus !== undefined && keys.includes(focus) ? focus : selected;
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const horizontal = orientation === 'horizontal';
  return (
    <div ref={ref} className={cx('ai-tabs', className)} data-orientation={orientation}>
      <div
        role="tablist"
        aria-orientation={orientation}
        aria-label={label ?? (config.locale === 'en-US' ? 'Tabs' : '选项卡')}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocus(undefined);
        }}
      >
        {items.map((item, index) => {
          const { key } = item;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={id + '-tab-' + index}
              ref={(node) => {
                if (node) buttons.current.set(key, node);
                else buttons.current.delete(key);
              }}
              aria-controls={id + '-panel-' + index}
              aria-selected={selected === key}
              disabled={locked || item.disabled}
              tabIndex={!locked && key === stop ? 0 : -1}
              onFocus={() => setFocus(key)}
              onClick={() => {
                if (selected !== key) change(key);
              }}
              onKeyDown={(event) => {
                if (
                  event.altKey ||
                  event.ctrlKey ||
                  event.metaKey ||
                  event.shiftKey ||
                  !keys.length
                )
                  return;
                const forward = horizontal
                  ? config.direction === 'rtl'
                    ? 'ArrowLeft'
                    : 'ArrowRight'
                  : 'ArrowDown';
                const back = horizontal
                  ? config.direction === 'rtl'
                    ? 'ArrowRight'
                    : 'ArrowLeft'
                  : 'ArrowUp';
                const pos = keys.indexOf(key);
                let target: string;
                if (event.key === 'Home') target = keys[0];
                else if (event.key === 'End') target = keys[keys.length - 1];
                else if (event.key === forward) target = keys[(pos + 1) % keys.length];
                else if (event.key === back) target = keys[(pos + keys.length - 1) % keys.length];
                else return;
                event.preventDefault();
                buttons.current.get(target)?.focus();
                if (activation === 'automatic' && target !== selected) change(target);
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item, index) => (
        <div
          key={item.key}
          role="tabpanel"
          id={id + '-panel-' + index}
          aria-labelledby={id + '-tab-' + index}
          tabIndex={0}
          hidden={selected !== item.key}
        >
          {(!destroyOnHidden || selected === item.key) && item.children}
        </div>
      ))}
    </div>
  );
});

export type SegmentedProps<T extends ChoiceValue = ChoiceValue> = Omit<
  RadioGroupProps<T>,
  'optionType'
> & { block?: boolean };
export function Segmented<T extends ChoiceValue>({
  block,
  className,
  defaultValue,
  ...props
}: SegmentedProps<T>) {
  const first = props.options.map(choice).find((item) => !item.disabled);
  return (
    <RadioGroup<T>
      {...props}
      optionType="button"
      defaultValue={defaultValue === undefined ? (first?.value ?? null) : defaultValue}
      className={cx('ai-segmented', className)}
      data-block={block || undefined}
    />
  );
}
