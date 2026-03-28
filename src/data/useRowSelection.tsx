import { useId, useState } from 'react';
import type { TableKey } from './Table';

export interface TableRowSelection<T> {
  type?: 'checkbox' | 'radio';
  selectedRowKeys?: readonly TableKey[];
  defaultSelectedRowKeys?: readonly TableKey[];
  onChange?: (keys: TableKey[], availableRows: T[]) => void;
  getCheckboxProps?: (row: T) => { disabled?: boolean; 'aria-label'?: string };
  selectAllLabel?: string;
}

type Entry<T> = { key: TableKey; record: T };

export function useRowSelection<T>(
  options: TableRowSelection<T> | undefined,
  rows: Entry<T>[],
  visible: Entry<T>[],
  disabled: boolean,
  en: boolean,
) {
  const name = useId();
  const [local, setLocal] = useState<readonly TableKey[]>(options?.defaultSelectedRowKeys ?? []);
  if (!options) return null;
  const keys = options.selectedRowKeys ?? local;
  const radio = options.type === 'radio';
  const selected = new Set(radio ? keys.slice(0, 1) : keys);
  const flags = new Map(
    visible.map(({ record, key }) => [key, options.getCheckboxProps?.(record)]),
  );
  const selectable = visible.map((row) => row.key).filter((key) => !flags.get(key)?.disabled);
  const count = selectable.filter((key) => selected.has(key)).length;
  const all = count > 0 && count === selectable.length;
  const mixed = count > 0 && !all;

  function commit(next: Set<TableKey>) {
    if (disabled || !options) return;
    const result = [...next];
    if (options.selectedRowKeys === undefined) setLocal(result);
    // Unknown keys persist for server pagination, but we never fabricate missing records.
    options.onChange?.(
      [...result],
      rows.filter(({ key }) => next.has(key)).map(({ record }) => record),
    );
  }

  return {
    header: radio ? (
      en ? (
        'Select'
      ) : (
        '选择'
      )
    ) : (
      <input
        type="checkbox"
        disabled={disabled || selectable.length === 0}
        aria-label={options.selectAllLabel ?? (en ? 'Select this page' : '全选本页')}
        ref={(node) => {
          if (node) node.indeterminate = mixed;
        }}
        checked={all}
        onChange={(event) => {
          // Native clicks clear indeterminate. Restore it until a new render commits.
          event.currentTarget.indeterminate = mixed;
          const next = new Set(selected);
          for (const key of selectable) {
            if (all) next.delete(key);
            else next.add(key);
          }
          commit(next);
        }}
      />
    ),
    cell(key: TableKey) {
      const props = flags.get(key);
      return (
        <input
          type={radio ? 'radio' : 'checkbox'}
          name={radio ? name : undefined}
          value={key}
          disabled={disabled || props?.disabled}
          aria-label={props?.['aria-label'] ?? (en ? `Select ${key}` : `选择 ${key}`)}
          checked={selected.has(key)}
          onChange={(event) => {
            if (props?.disabled) return;
            const next = radio ? new Set<TableKey>() : new Set(selected);
            if (event.currentTarget.checked) next.add(key);
            else next.delete(key);
            commit(next);
          }}
        />
      );
    },
    has(key: TableKey) {
      return selected.has(key);
    },
  };
}
