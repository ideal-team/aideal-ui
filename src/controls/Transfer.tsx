import * as React from 'react';
import { useConfig } from '../theme';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';
import { Checkbox } from './Checkbox';
import { Input } from './Input';
import type { ChoiceValue } from './choice';
export interface TransferItem {
  key: ChoiceValue;
  title: string;
  disabled?: boolean;
}
export interface TransferProps {
  dataSource: readonly TransferItem[];
  targetKeys?: readonly ChoiceValue[];
  defaultTargetKeys?: readonly ChoiceValue[];
  selectedKeys?: readonly ChoiceValue[];
  defaultSelectedKeys?: readonly ChoiceValue[];
  titles?: readonly [string, string];
  disabled?: boolean;
  showSearch?: boolean;
  onChange?: (next: ChoiceValue[], direction: 'left' | 'right', moved: ChoiceValue[]) => void;
  onSelectChange?: (left: ChoiceValue[], right: ChoiceValue[]) => void;
  render?: (item: TransferItem) => React.ReactNode;
}
export function Transfer({
  dataSource,
  targetKeys,
  defaultTargetKeys = [],
  selectedKeys,
  defaultSelectedKeys = [],
  titles,
  disabled,
  showSearch,
  onChange,
  onSelectChange,
  render,
}: TransferProps) {
  const config = useConfig(),
    zh = config.locale === 'zh-CN',
    locked = disabled ?? config.disabled;
  const labels = titles ?? (zh ? ['可选', '已分配'] : ['Available', 'Assigned']);
  const [target, setTarget, resetTarget] = useControllableState({
    value: targetKeys,
    defaultValue: defaultTargetKeys,
  });
  const [selected, setSelected, resetSelection] = useControllableState({
    value: selectedKeys,
    defaultValue: defaultSelectedKeys,
  });
  const [queries, search] = React.useState(['', '']);
  const ref = useFieldRef<HTMLFieldSetElement>(null, () => {
    resetTarget();
    resetSelection();
    search(['', '']);
  });
  const targetSet = new Set(target),
    marks = new Set(selected);
  const all = new Map(dataSource.map((x) => [x.key, x]));
  if (all.size !== dataSource.length || targetSet.size !== target.length)
    throw Error('Transfer keys must be unique');
  const left = dataSource.filter((x) => !targetSet.has(x.key)),
    right = target.flatMap((k) => all.get(k) ?? []);
  const panels = [left, right].map((list, i) => {
    const visible = list.filter(
      (x) => !showSearch || x.title.toLowerCase().includes(queries[i].toLowerCase()),
    );
    const enabled = visible.filter((x) => !x.disabled).map((x) => x.key);
    const marked = enabled.filter((k) => marks.has(k));
    return { visible, enabled, marked };
  });
  function mark(keys: ChoiceValue[], checked: boolean, nextTarget = targetSet) {
    if (locked) return;
    const next = new Set(marks);
    keys.forEach((key) => (checked ? next.add(key) : next.delete(key)));
    const values = [...next];
    setSelected(values);
    onSelectChange?.(
      values.filter((k) => !nextTarget.has(k)),
      values.filter((k) => nextTarget.has(k)),
    );
  }
  function move(i: number) {
    const moved = panels[i].marked;
    if (locked || !moved.length) return;
    const movement = new Set(moved);
    const next = i === 0 ? [...target, ...moved] : target.filter((k) => !movement.has(k));
    setTarget(next);
    mark(moved, false, new Set(next));
    onChange?.(next, i === 0 ? 'right' : 'left', moved);
  }
  function panel(i: number) {
    const { visible, enabled, marked } = panels[i];
    return (
      <fieldset>
        <legend>{labels[i]}</legend>
        {showSearch && (
          <Input
            allowClear
            aria-label={(zh ? '搜索' : 'Search ') + labels[i]}
            value={queries[i]}
            onValueChange={(q) => search((prev) => prev.map((old, j) => (j === i ? q : old)))}
            disabled={locked}
          />
        )}
        <Checkbox
          disabled={locked || !enabled.length}
          checked={!!enabled.length && enabled.length === marked.length}
          indeterminate={!!marked.length && marked.length !== enabled.length}
          onCheckedChange={(v) => mark(enabled, v)}
        >
          {zh ? '全选可见项' : 'Select visible'} ({marked.length}/{enabled.length})
        </Checkbox>
        <div className="ai-transfer-list">
          {visible.map((x) => (
            <Checkbox
              key={typeof x.key + ':' + x.key}
              checked={marks.has(x.key)}
              disabled={locked || x.disabled === true}
              onCheckedChange={(v) => mark([x.key], v)}
            >
              {render?.(x) ?? x.title}
            </Checkbox>
          ))}
          {!visible.length && <span>{zh ? '暂无数据' : 'No items'}</span>}
        </div>
      </fieldset>
    );
  }
  return (
    <fieldset className="ai-transfer" ref={ref} disabled={locked}>
      {panel(0)}
      <div className="ai-transfer-controls">
        {panels.map(({ marked }, i) => (
          <button
            type="button"
            key={i}
            disabled={locked || !marked.length}
            onClick={() => move(i)}
          >
            {zh ? '移至' : 'Move to '}
            {labels[1 - i]} ({marked.length})
          </button>
        ))}
      </div>
      {panel(1)}
    </fieldset>
  );
}
