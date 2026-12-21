import * as React from 'react';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
import { useFieldRef } from '../controls/field';
import { Input } from '../controls/Input';
import { VirtualTree, indexNodes } from './VirtualTree';
import type { TreeKey, TreeNode } from '../data/Tree';

export interface SelectOption {
  value: TreeKey;
  label: string;
  disabled?: boolean;
}
interface Shared {
  'aria-label': string;
  value?: TreeKey | null;
  defaultValue?: TreeKey | null;
  onChange?: (value: TreeKey | null) => void;
  showSearch?: boolean;
  allowClear?: boolean;
  disabled?: boolean;
  placeholder?: string;
  onSearch?: (text: string) => void;
}
export interface SelectProps extends Shared {
  options: readonly SelectOption[];
}
export interface TreeSelectProps extends Shared {
  treeData: readonly TreeNode[];
  listHeight?: number;
  defaultExpandAll?: boolean;
}

function Picker({
  options,
  value,
  defaultValue = null,
  onChange,
  allowClear,
  showSearch,
  disabled,
  placeholder,
  onSearch,
  'aria-label': label,
  branch,
}: SelectProps & { branch?: TreeSelectProps }) {
  const config = useConfig(),
    locked = disabled ?? config.disabled,
    zh = config.locale === 'zh-CN';
  const [current, choose, reset] = useControllableState<TreeKey | null>({
    value,
    defaultValue,
    onChange: (v) => onChange?.(v),
  });
  const button = React.useRef<HTMLButtonElement>(null),
    panel = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [point, setPoint] = React.useState<TreeKey | null>(null);
  const id = React.useId();
  const box = React.useRef<HTMLInputElement>(null);
  const visible = open && !locked;
  const selected = options.find((o) => o.value === current);
  const matches = options.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const hierarchical = !!branch && !query.trim();
  const active = matches.findIndex((o) => o.value === point && !o.disabled);
  const actId = active >= 0 ? id + '-' + active : undefined;
  const close = React.useCallback(() => {
    setOpen(false);
    setPoint(null);
    setQuery('');
  }, []);
  React.useEffect(() => {
    // A new permission to edit must not restore an obsolete search or steal focus.
    if (locked) close();
  }, [locked, close]);
  const ref = useFieldRef<HTMLFieldSetElement>(null, () => {
    reset();
    close();
  });
  React.useEffect(() => {
    if (!visible) return;
    if (showSearch) box.current?.focus();
    else panel.current?.querySelector<HTMLElement>('[role="tree"],[role="listbox"]')?.focus();
    const dismiss = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [visible, showSearch, ref, close]);
  React.useEffect(() => {
    if (actId && visible && !hierarchical)
      document.getElementById(actId)?.scrollIntoView?.({ block: 'nearest' });
  }, [actId, visible, hierarchical]);
  function submit(v: TreeKey | null) {
    if (locked) return;
    choose(v);
    close();
    button.current?.focus();
  }
  function move(e: React.KeyboardEvent) {
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229 || locked) return;
    if (e.key === 'Escape' && visible) {
      e.preventDefault();
      close();
      button.current?.focus();
      return;
    }
    if (!visible) return;
    if (hierarchical) {
      if (e.key === 'ArrowDown' && e.target === box.current) {
        e.preventDefault();
        panel.current?.querySelector<HTMLElement>('[role=tree]')?.focus();
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0) submit(matches[active].value);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const direction = e.key === 'ArrowDown' ? 1 : -1;
    let idx = active < 0 ? (direction === 1 ? -1 : 0) : active;
    for (let n = 0; n < matches.length; n++) {
      idx = (idx + direction + matches.length) % matches.length;
      if (!matches[idx].disabled) {
        setPoint(matches[idx].value);
        break;
      }
    }
  }
  const listId = id + '-list';
  return (
    <fieldset
      className="ai-picker"
      ref={ref}
      disabled={locked}
      onKeyDown={move}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        ref={button}
        aria-label={label + (selected ? ' · ' + selected.label : '')}
        aria-expanded={visible}
        aria-controls={visible ? id : undefined}
        onKeyDown={(e) => {
          if (!locked && !visible && e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        onClick={() => {
          if (!locked) visible ? close() : setOpen(true);
        }}
      >
        {selected?.label ?? placeholder ?? (zh ? '请选择' : 'Choose')} <span aria-hidden>▾</span>
      </button>
      {allowClear && current !== null && (
        <button type="button" onClick={() => submit(null)} aria-label={zh ? '清除' : 'Clear'}>
          ×
        </button>
      )}
      {visible && (
        <div
          className="ai-picker-panel"
          id={id}
          ref={panel}
          onMouseDown={(e) => {
            if ((e.target as Element).closest('[role=option]')) e.preventDefault();
          }}
        >
          {showSearch && (
            <Input
              disabled={locked}
              ref={box}
              aria-label={(zh ? '搜索' : 'Search ') + label}
              autoComplete="off"
              value={query}
              onValueChange={(s) => {
                setPoint(null);
                setQuery(s);
                onSearch?.(s);
              }}
              role={hierarchical ? 'searchbox' : 'combobox'}
              aria-controls={hierarchical ? undefined : listId}
              aria-expanded={hierarchical ? undefined : true}
              aria-activedescendant={hierarchical ? undefined : actId}
            />
          )}
          {branch && hierarchical ? (
            <VirtualTree
              disabled={locked}
              aria-label={label}
              height={branch.listHeight ?? 200}
              treeData={branch.treeData}
              defaultExpandAll={branch.defaultExpandAll}
              selectedKeys={current === null ? [] : [current]}
              onSelect={(_, node) => submit(node.key)}
            />
          ) : (
            <div
              id={listId}
              role="listbox"
              aria-label={label}
              tabIndex={showSearch ? -1 : 0}
              aria-activedescendant={actId}
            >
              {matches.map((o, i) => (
                <div
                  key={typeof o.value + ':' + o.value}
                  role="option"
                  id={id + '-' + i}
                  aria-selected={current === o.value}
                  aria-disabled={o.disabled}
                  data-active={active === i || undefined}
                  onClick={() => {
                    if (!o.disabled) submit(o.value);
                  }}
                >
                  {o.label}
                </div>
              ))}
              {!matches.length && <div role="status">{zh ? '暂无数据' : 'No results'}</div>}
            </div>
          )}
        </div>
      )}
    </fieldset>
  );
}
export function Select(props: SelectProps) {
  return <Picker {...props} />;
}
export function TreeSelect(props: TreeSelectProps) {
  const options = React.useMemo(
    () =>
      indexNodes(props.treeData).rows.map((entry) => {
        const labels = [entry.node.title];
        for (let p = entry.parent; p; p = p.parent) labels.push(p.node.title);
        return {
          value: entry.node.key,
          label: labels.reverse().join(' / '),
          disabled: entry.locked,
        };
      }),
    [props.treeData],
  );
  return <Picker {...props} options={options} branch={props} />;
}
