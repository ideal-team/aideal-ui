import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Trigger } from '../surface/popup';
import type { TableColumn, TableFilterOption, TableFilters, TableFilterValue } from './Table';

const noPredicates: never[] = [];

function validate(value: TableFilterValue) {
  if (typeof value !== 'string' && typeof value !== 'boolean' && !Number.isFinite(value))
    throw new TypeError('Table filters require a string, finite number or boolean');
}
function selection<T>(column: TableColumn<T>, values?: readonly TableFilterValue[] | null) {
  const supplied = values ?? [];
  supplied.forEach(validate);
  const unique = [...new Set(supplied)];
  return column.filterMultiple === false ? unique.slice(0, 1) : unique;
}
function same(a: readonly TableFilterValue[], b: readonly TableFilterValue[]) {
  const keys = new Set(a);
  return a.length === b.length && b.every((value) => keys.has(value));
}

export function useTableFilters<T>(
  columns: readonly TableColumn<T>[],
  change: ((filters: TableFilters, columnKey: string) => void) | undefined,
) {
  const [local, setLocal] = useState(
    () =>
      new Map(
        columns.map((column) => [column.key, selection(column, column.defaultFilteredValue)]),
      ),
  );
  const state = useMemo(() => {
    const values = new Map<string, TableFilterValue[]>();
    const predicates: ((record: T) => boolean)[] = [];
    for (const column of columns) {
      const { key, filters, filteredValue, onFilter } = column;
      if (
        !filters &&
        !onFilter &&
        filteredValue === undefined &&
        column.defaultFilteredValue === undefined
      )
        continue;
      const keys = new Set<TableFilterValue>();
      for (const option of filters ?? []) {
        validate(option.value);
        if (keys.has(option.value))
          throw new Error('Duplicate Table filter value in column ' + key);
        keys.add(option.value);
      }
      const chosen = selection(
        column,
        filteredValue === undefined ? local.get(key) : filteredValue,
      );
      values.set(key, chosen);
      if (chosen.length && onFilter)
        predicates.push((record) => chosen.some((value) => onFilter(value, record)));
    }
    // Ignore column and option order when deciding whether the current page is still meaningful.
    const signature = JSON.stringify(
      [...values]
        .filter(([, list]) => list.length)
        .map(([key, list]) => JSON.stringify([key, list.map((v) => JSON.stringify(v)).sort()]))
        .sort(),
    );
    return { values, predicates: predicates.length ? predicates : noPredicates, signature };
  }, [columns, local]);

  function commit(column: TableColumn<T>, next: TableFilterValue[]) {
    const { key } = column;
    if (same(state.values.get(key) ?? [], next)) return;
    if (column.filteredValue === undefined) setLocal((old) => new Map(old).set(key, [...next]));
    const proposal = new Map(state.values).set(key, next);
    change?.(
      Object.fromEntries(
        [...proposal].map(([name, list]) => [name, list.length ? [...list] : null]),
      ),
      key,
    );
  }
  return { ...state, commit };
}

interface FilterProps {
  name: string;
  options: readonly TableFilterOption[];
  multiple: boolean;
  disabled: boolean;
  en: boolean;
  selected: TableFilterValue[];
  apply: (value: TableFilterValue[]) => void;
}

export function TableFilter({
  name,
  options,
  multiple,
  selected,
  apply,
  disabled,
  en,
}: FilterProps) {
  const [draft, setDraft] = useState<TableFilterValue[] | null>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLFieldSetElement>(null);
  const id = useId();
  const open = draft !== null && !disabled;
  const toggle = useCallback(
    (shown: boolean) => setDraft(shown ? [...selected] : null),
    [selected],
  );
  const label = (en ? 'Filter ' : '筛选 ') + name;
  const identity = JSON.stringify([
    multiple,
    selected,
    options.map((o) => [o.value, !!o.disabled]),
  ]);
  useEffect(() => {
    setDraft(null);
  }, [disabled, identity]);
  useEffect(() => {
    if (!open) return;
    // Trigger promotes the panel to the top layer before the first option receives focus.
    const node = panel.current;
    queueMicrotask(() => {
      if (!node?.isConnected) return;
      const first =
        node.querySelector<HTMLInputElement>('input:enabled:checked') ??
        node.querySelector<HTMLInputElement>('input:enabled') ??
        node.querySelector<HTMLButtonElement>('button:enabled');
      first?.focus();
    });
  }, [open]);

  function finish(list: TableFilterValue[]) {
    setDraft(null);
    anchor.current?.closest('button')?.focus();
    if (!disabled) apply(list);
  }
  return (
    <Trigger
      disabled={disabled}
      open={open}
      onOpenChange={toggle}
      content={
        draft && (
          <fieldset ref={panel} className="ai-table-filter">
            <legend>{label}</legend>
            {options.map(({ value, text, disabled: locked }) => (
              <label key={typeof value + ':' + value}>
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name={multiple ? undefined : id}
                  // Option values belong to this draft, including when a Table sits in a form.
                  form={id + '-standalone'}
                  disabled={locked}
                  checked={draft.includes(value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      finish(draft);
                    }
                  }}
                  onChange={(event) => {
                    if (!multiple) setDraft([value]);
                    else if (event.currentTarget.checked) setDraft([...draft, value]);
                    else setDraft(draft.filter((key) => key !== value));
                  }}
                />
                {text}
              </label>
            ))}
            <div className="ai-actions">
              <button
                type="button"
                disabled={!draft.length && !selected.length}
                onClick={() => finish([])}
              >
                {en ? 'Clear' : '清除'}
              </button>
              <button type="button" onClick={() => finish(draft)}>
                {en ? 'Apply' : '确定'}
              </button>
            </div>
          </fieldset>
        )
      }
    >
      <span
        ref={anchor}
        className="ai-table-filter-icon"
        data-active={selected.length > 0 || undefined}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M1.5 2.5h13L9.5 8v4l-3 1.5V8z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            fill={selected.length ? 'currentColor' : 'none'}
          />
        </svg>
        <span>{label}</span>
        {selected.length > 0 && <small aria-hidden="true">{selected.length}</small>}
      </span>
    </Trigger>
  );
}
