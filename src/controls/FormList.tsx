import { useId, useReducer, useRef, type ReactNode } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
import { useClientLayoutEffect } from './field';

type Entry = { id: string | number };
export interface FormListRow<T extends Entry> {
  /** Stable within the lifetime of this row. Apply to the main input. */
  inputId: string;
  index: number;
  item: Readonly<T>;
  /** Replace the whole row, preserving its id. */
  update: (next: T) => void;
}
export interface FormListProps<T extends Entry> {
  /** Accessible group name, also used by the Add button. */
  label: string;
  /** Keep every id stable and unique across edits and sorting. */
  value: readonly T[];
  onChange: (next: T[]) => void;
  /** Called on Add only. Return a fresh entry with a unique id. */
  create: () => T;
  children: (row: FormListRow<T>) => ReactNode;
  error?: string;
  className?: string;
  disabled?: boolean;
}
function identity({ id }: Entry) {
  if (typeof id === 'number' ? !Number.isFinite(id) : typeof id !== 'string' || !id.trim())
    throw new Error('FormList requires a non-empty string or finite numeric id');
  return typeof id + ':' + id;
}
function keysOf(rows: readonly Entry[]) {
  const keys = rows.map(identity);
  if (new Set(keys).size !== keys.length) throw new Error('Duplicate FormList id');
  return keys;
}
function Fields<T extends Entry>({
  children,
  ...row
}: Omit<FormListRow<T>, 'inputId'> & Pick<FormListProps<T>, 'children'>) {
  const inputId = useId();
  return <div className="ai-form-list-fields">{children({ ...row, inputId })}</div>;
}

type Intent = { keys: string[]; target: number; message: string };

export function FormList<T extends Entry>({
  label,
  value,
  onChange,
  create,
  children,
  error,
  className,
  disabled,
}: FormListProps<T>) {
  const { locale, disabled: groupDisabled } = useConfig();
  const en = locale === 'en-US';
  const locked = disabled ?? groupDisabled;
  const keys = keysOf(value);
  const desc = useId();
  const list = useRef<HTMLOListElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const pending = useRef<Intent | null>(null);
  const [, flush] = useReducer((n: number) => n + 1, 0);
  // A local render expires the intent even if a controlled parent rejects this change.
  useClientLayoutEffect(() => {
    const intent = pending.current;
    pending.current = null;
    if (
      !intent ||
      locked ||
      intent.keys.length !== keys.length ||
      !keys.every((key, i) => key === intent.keys[i])
    )
      return;
    const row =
      intent.target < 0
        ? null
        : (list.current?.children.item(intent.target) as HTMLLIElement | null);
    const input = row?.firstElementChild?.querySelector<HTMLElement>(
      'input:not([type="hidden"]):enabled, textarea:enabled, select:enabled, button:enabled, [contenteditable="true"]',
    );
    (input ?? row ?? add.current)?.focus();
    if (status.current) status.current.textContent = intent.message;
  });

  function request(next: T[], target: number, message: string) {
    if (locked) return;
    pending.current = { keys: keysOf(next), target, message };
    flush();
    onChange(next);
  }
  function append() {
    if (locked) return;
    const next = [...value, create()];
    request(
      next,
      value.length,
      en ? 'Added row ' + next.length : '已添加第 ' + next.length + ' 项',
    );
  }
  function remove(i: number) {
    const next = value.filter((_, n) => n !== i);
    request(
      next,
      Math.min(i, next.length - 1),
      en
        ? 'Removed row ' + (i + 1) + '. ' + next.length + ' remaining'
        : '已删除第 ' + (i + 1) + ' 项，剩余 ' + next.length + ' 项',
    );
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= value.length) return;
    const next = value.slice();
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row);
    request(
      next,
      to,
      en
        ? 'Moved row ' + (from + 1) + ' to ' + (to + 1)
        : '第 ' + (from + 1) + ' 项已移至第 ' + (to + 1) + ' 项',
    );
  }
  return (
    <fieldset
      className={cx('ai-form-list', className)}
      disabled={locked}
      aria-describedby={error ? desc : undefined}
      aria-invalid={!!error || undefined}
    >
      <legend>{label}</legend>
      <ol ref={list} role="list">
        {value.map((item, index) => {
          const count = index + 1;
          function update(next: T) {
            if (locked || Object.is(item, next)) return;
            if (identity(next) !== keys[index])
              throw new Error('FormList update must preserve id');
            const result = value.slice();
            result[index] = next;
            onChange(result);
          }
          return (
            <li
              key={keys[index]}
              tabIndex={-1}
              aria-label={en ? 'Row ' + count : '第 ' + count + ' 项'}
            >
              <Fields<T> index={index} item={item} update={update}>
                {children}
              </Fields>
              <div className="ai-form-list-actions">
                <button
                  type="button"
                  disabled={index === 0}
                  aria-label={en ? 'Move row ' + count + ' up' : '上移第 ' + count + ' 项'}
                  onClick={() => move(index, index - 1)}
                >
                  {en ? 'Up' : '上移'}
                </button>
                <button
                  type="button"
                  disabled={index === value.length - 1}
                  aria-label={en ? 'Move row ' + count + ' down' : '下移第 ' + count + ' 项'}
                  onClick={() => move(index, index + 1)}
                >
                  {en ? 'Down' : '下移'}
                </button>
                <button
                  type="button"
                  aria-label={en ? 'Remove row ' + count : '删除第 ' + count + ' 项'}
                  onClick={() => remove(index)}
                >
                  {en ? 'Remove' : '删除'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" ref={add} onClick={append}>
        {(en ? 'Add ' : '添加') + label}
      </button>
      <span ref={status} role="status" className="ai-form-list-status" aria-atomic="true" />
      {error && (
        <div role="alert" id={desc} className="ai-form-error">
          {error}
        </div>
      )}
    </fieldset>
  );
}
