import * as React from 'react';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
import { useFieldRef } from '../controls/field';
import { NativeSelect } from '../controls/NativeSelect';
import type { ChoiceValue } from '../controls/choice';
export interface CascaderOption {
  value: ChoiceValue;
  label: string;
  disabled?: boolean;
  children?: readonly CascaderOption[];
}
export interface CascaderProps {
  legend: string;
  options: readonly CascaderOption[];
  value?: readonly ChoiceValue[];
  defaultValue?: readonly ChoiceValue[];
  onChange?: (path: ChoiceValue[], options: CascaderOption[]) => void;
  onComplete?: (path: ChoiceValue[], options: CascaderOption[]) => void;
  labels?: readonly string[];
  disabled?: boolean;
  allowClear?: boolean;
  required?: boolean;
}
export function Cascader({
  legend,
  options,
  value,
  defaultValue = [],
  onChange,
  onComplete,
  labels,
  disabled,
  allowClear = true,
  required,
}: CascaderProps) {
  const config = useConfig(),
    blocked = disabled ?? config.disabled;
  const zh = config.locale === 'zh-CN';
  const [path, set, reset] = useControllableState<readonly ChoiceValue[]>({
    value,
    defaultValue,
  });
  const ref = useFieldRef<HTMLFieldSetElement>(null, reset);
  const picked: CascaderOption[] = [];
  const levels: {
    items: readonly CascaderOption[];
    locked: boolean;
    selected: ChoiceValue | null;
  }[] = [];
  let items: readonly CascaderOption[] | undefined = options;
  let locked = blocked;
  while (items) {
    const key = path[levels.length];
    const entry: CascaderOption | undefined = items.find((x) => x.value === key);
    levels.push({ items, locked, selected: entry?.value ?? null });
    if (!entry) break;
    picked.push(entry);
    locked = locked || !!entry.disabled;
    items = entry.children?.length ? entry.children : undefined;
  }
  function change(index: number, key: ChoiceValue | null) {
    const level = levels[index];
    if (level.locked) return;
    const option = level.items.find((x) => x.value === key);
    if (option?.disabled) return;
    const records = picked.slice(0, index);
    if (option) records.push(option);
    const next = records.map((x) => x.value);
    set(next);
    onChange?.([...next], [...records]);
    if (option && !option.children?.length) onComplete?.([...next], [...records]);
  }
  return (
    <fieldset className="ai-cascader" ref={ref} disabled={blocked}>
      <legend>{legend}</legend>
      {levels.map(({ items, locked, selected }, index) => (
        <label key={index}>
          {labels?.[index] ?? (zh ? '第 ' + (index + 1) + ' 级' : 'Level ' + (index + 1))}
          <NativeSelect<ChoiceValue>
            options={items.map((x) => ({
              value: x.value,
              label: x.label,
              formValue: typeof x.value + ':' + x.value,
              disabled: x.disabled,
            }))}
            required={required}
            disabled={locked}
            value={selected}
            allowClear={allowClear}
            onChange={(key) => change(index, key)}
          />
        </label>
      ))}
    </fieldset>
  );
}
