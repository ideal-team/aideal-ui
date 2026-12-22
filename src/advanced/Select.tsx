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
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  id?: string;
  /** One entry per selected key in FormData. Omit to opt out of native submission. */
  name?: string;
  /** ID of the form owner if this control is rendered outside the form. */
  form?: string;
  /** Defaults to true for multiple selection. */
  showSearch?: boolean;
  /** Clear all removable keys. Disabled tags are retained. */
  allowClear?: boolean;
  disabled?: boolean;
  placeholder?: string;
  onSearch?: (text: string) => void;
  onClear?: () => void;
}
interface Single {
  value?: TreeKey | null;
  defaultValue?: TreeKey | null;
  onChange?: (value: TreeKey | null) => void;
}
interface Many {
  /** Ordered keys, independent of the current search results. */
  value?: readonly TreeKey[];
  defaultValue?: readonly TreeKey[];
  /** A new array in selection order. An empty selection is []. */
  onChange?: (value: TreeKey[]) => void;
}
interface TreeSource {
  treeData: readonly TreeNode[];
  listHeight?: number;
  defaultExpandAll?: boolean;
}
type Selection = (Single & { multiple?: false }) | (Many & { multiple: true });
export type SelectProps = Shared & { options: readonly SelectOption[] } & (
    | (Single & { mode?: undefined })
    | (Many & { mode: 'multiple' })
  );
export type TreeSelectProps = Shared & TreeSource & Selection;

const keyOf = (key: TreeKey) => typeof key + ':' + key;
const one = (key?: TreeKey | null) => (key == null ? [] : [key]);

function Picker(
  props: Shared &
    Selection & {
      options: readonly SelectOption[];
      branch?: TreeSource;
    },
) {
  const {
    options,
    multiple = false,
    allowClear,
    showSearch = multiple,
    disabled,
    placeholder,
    onSearch,
    onClear,
    name,
    form,
    'aria-label': label,
    branch,
  } = props;
  const config = useConfig(),
    locked = disabled ?? config.disabled,
    zh = config.locale === 'zh-CN';
  const [current, choose, reset] = useControllableState<readonly TreeKey[]>({
    value: props.multiple
      ? props.value
      : props.value === undefined
        ? undefined
        : one(props.value),
    defaultValue: props.multiple ? (props.defaultValue ?? []) : one(props.defaultValue),
    onChange: (keys) => {
      if (props.multiple) props.onChange?.([...keys]);
      else props.onChange?.(keys[0] ?? null);
    },
  });
  const button = React.useRef<HTMLButtonElement>(null),
    panel = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [point, setPoint] = React.useState<TreeKey | null>(null);
  const id = React.useId();
  const box = React.useRef<HTMLInputElement>(null);
  const visible = open && !locked;
  const byKey = React.useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  const selected = new Set(current);
  const keys = Array.from(selected);
  const fixed = (key: TreeKey) => multiple && !!byKey.get(key)?.disabled;
  const removable = keys.filter((key) => !fixed(key));
  const title = byKey.get(keys[0])?.label;
  const term = query.trim().toLowerCase();
  const matches = term ? options.filter((o) => o.label.toLowerCase().includes(term)) : options;
  const hierarchical = !!branch && !term;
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

  function finish() {
    close();
    button.current?.focus();
  }
  function remove(key: TreeKey) {
    if (locked || fixed(key) || !selected.has(key)) return;
    choose(keys.filter((k) => k !== key));
  }
  function pick(key: TreeKey) {
    if (locked || byKey.get(key)?.disabled) return;
    if (!multiple) {
      if (!selected.has(key)) choose([key]);
      finish();
      return;
    }
    if (selected.has(key)) remove(key);
    else choose([...keys, key]);
    setQuery('');
    setPoint(key);
  }
  function clear() {
    if (locked || !removable.length) return;
    choose(keys.filter(fixed));
    onClear?.();
    finish();
  }
  function move(e: React.KeyboardEvent) {
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229 || locked) return;
    if (e.key === 'Escape' && visible) {
      e.preventDefault();
      finish();
      return;
    }
    // Native clear and tag buttons own their Enter and Space keys.
    const trigger = e.target === button.current;
    if (!trigger && !panel.current?.contains(e.target as Node)) return;
    if (multiple && e.key === 'Backspace' && !query && removable.length) {
      e.preventDefault();
      if (!e.repeat) remove(removable[removable.length - 1]);
      return;
    }
    if (!visible || trigger) return;
    if (hierarchical) {
      if (e.target === box.current) {
        if (e.key === 'Enter') e.preventDefault();
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          panel.current?.querySelector<HTMLElement>('[role=tree]')?.focus();
        }
      }
      return;
    }
    const typing = e.target === box.current;
    if (e.key === 'Enter' || (!typing && e.key === ' ')) {
      e.preventDefault();
      if (!e.repeat && active >= 0) pick(matches[active].value);
      return;
    }
    const edge = !typing && (e.key === 'Home' || e.key === 'End');
    if (!edge && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const direction = e.key === 'ArrowDown' || e.key === 'Home' ? 1 : -1;
    let idx = edge || active < 0 ? (direction === 1 ? -1 : 0) : active;
    for (let n = 0; n < matches.length; n++) {
      idx = (idx + direction + matches.length) % matches.length;
      if (!matches[idx].disabled) {
        setPoint(matches[idx].value);
        break;
      }
    }
  }
  const listId = id + '-list';
  const prompt = placeholder ?? (zh ? '请选择' : 'Choose');
  const summary = zh ? '已选 ' + keys.length + ' 项' : keys.length + ' selected';
  return (
    <fieldset
      className="ai-picker"
      data-multiple={multiple || undefined}
      aria-label={multiple ? (zh ? label + '多选' : label + ' choices') : undefined}
      ref={ref}
      form={form}
      disabled={locked}
      onKeyDown={move}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        ref={button}
        id={props.id}
        aria-invalid={props['aria-invalid']}
        aria-label={label + (!multiple && title ? ' · ' + title : '')}
        aria-haspopup={hierarchical ? 'tree' : 'listbox'}
        aria-describedby={
          [props['aria-describedby'], multiple && id + '-summary'].filter(Boolean).join(' ') ||
          undefined
        }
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
        {multiple ? (keys.length ? summary : prompt) : (title ?? prompt)}{' '}
        <span aria-hidden>▾</span>
      </button>
      {allowClear && !!removable.length && (
        <button type="button" onClick={clear} aria-label={zh ? '清除' : 'Clear'}>
          ×
        </button>
      )}
      {multiple && (
        <>
          <span className="ai-picker-summary" role="status" id={id + '-summary'}>
            {summary}
          </span>
          {!!keys.length && (
            <ul className="ai-picker-tags" aria-label={zh ? '已选' + label : 'Selected ' + label}>
              {keys.map((key) => {
                const text = byKey.get(key)?.label ?? String(key);
                return (
                  <li key={keyOf(key)} aria-disabled={fixed(key) || undefined}>
                    {text}
                    {!fixed(key) && (
                      <button
                        type="button"
                        aria-label={(zh ? '移除 ' : 'Remove ') + text}
                        onClick={() => {
                          remove(key);
                          finish();
                        }}
                      >
                        ×
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {name &&
        keys.map((key) => (
          <input type="hidden" key={keyOf(key)} name={name} value={String(key)} form={form} />
        ))}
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
              multiple={multiple}
              selectedKeys={keys}
              onSelect={(_, node) => pick(node.key)}
            />
          ) : (
            <>
              <div
                id={listId}
                role="listbox"
                aria-label={label}
                aria-multiselectable={multiple || undefined}
                tabIndex={showSearch ? -1 : 0}
                aria-activedescendant={actId}
              >
                {matches.map((o, i) => (
                  <div
                    key={keyOf(o.value)}
                    role="option"
                    id={id + '-' + i}
                    aria-selected={selected.has(o.value)}
                    aria-disabled={o.disabled}
                    data-active={active === i || undefined}
                    onClick={() => pick(o.value)}
                  >
                    {o.label}
                  </div>
                ))}
              </div>
              {!matches.length && <div role="status">{zh ? '暂无数据' : 'No results'}</div>}
            </>
          )}
        </div>
      )}
    </fieldset>
  );
}
export function Select(props: SelectProps) {
  return props.mode === 'multiple' ? (
    <Picker key="many" {...props} multiple />
  ) : (
    <Picker {...props} />
  );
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
  return (
    <Picker
      key={props.multiple ? 'many' : 'single'}
      {...props}
      options={options}
      branch={props}
    />
  );
}
