import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
import { useFieldRef, useClientLayoutEffect } from '../controls/field';
export interface MentionOption {
  value: string;
  label?: string;
  disabled?: boolean;
}
export interface MentionsProps
  extends Omit<
    ComponentPropsWithoutRef<'textarea'>,
    'children' | 'onSelect' | 'onChange' | 'defaultValue' | 'value' | 'prefix'
  > {
  options: readonly MentionOption[];
  prefix?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (next: string) => void;
  onSelect?: (item: MentionOption) => void;
  onSearch?: (query: string) => void;
}
export function findMention(text: string, start: number, end: number, prefix = '@') {
  if (start !== end || start < 0 || start > text.length || !prefix || /\s/.test(prefix))
    return null;
  const left = text.slice(0, start);
  const at = left.lastIndexOf(prefix);
  if (at < 0 || (at > 0 && !/\s/.test(left[at - 1]))) return null;
  const query = left.slice(at + prefix.length);
  if (/\s/.test(query)) return null;
  return { at, query };
}
export const Mentions = forwardRef<HTMLTextAreaElement, MentionsProps>(function Mentions(
  {
    options,
    prefix = '@',
    value,
    defaultValue = '',
    onChange,
    onSelect,
    onSearch,
    disabled,
    readOnly,
    className,
    maxLength,
    onKeyDown,
    onClick,
    onKeyUp,
    onBlur,
    onFocus,
    onCompositionStart,
    onCompositionEnd,
    ...p
  },
  ref,
) {
  const cfg = useConfig();
  const locked = disabled ?? cfg.disabled;
  const [text, set, reset] = useControllableState({
    value,
    defaultValue,
    onChange: (t) => onChange?.(t),
  });
  const [cursor, locate] = useState<number | null>(null);
  const [active, highlight] = useState(0);
  const composing = useRef(false),
    list = useId();
  const pending = useRef<{ next: string; pos: number } | null>(null);
  const node = useFieldRef(ref, (el) => {
    reset();
    locate(null);
    if (value !== undefined) el.value = value;
  });
  const query =
    cursor === null || locked || readOnly ? null : findMention(text, cursor, cursor, prefix);
  const search = useRef(onSearch);
  useClientLayoutEffect(() => {
    search.current = onSearch;
  });
  useEffect(() => {
    if (query) search.current?.(query.query);
  }, [query?.query, query?.at]);
  useClientLayoutEffect(() => {
    const wanted = pending.current;
    if (!wanted) return;
    pending.current = null;
    if (wanted.next === text) node.current?.setSelectionRange(wanted.pos, wanted.pos);
  });
  const rows = query
    ? options.filter((item) => {
        if (item.disabled || !item.value || /\s/.test(item.value)) return false;
        const k = query.query.toLowerCase();
        if (!item.value.toLowerCase().includes(k) && !item.label?.toLowerCase().includes(k))
          return false;
        return (
          maxLength === undefined ||
          text.length - query.query.length + item.value.length + 1 <= maxLength
        );
      })
    : [];
  const index = active < rows.length ? active : 0;
  const id = rows.length ? list + '-' + index : undefined;
  useEffect(() => {
    if (id) document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
  }, [id]);
  function update(el: HTMLTextAreaElement) {
    highlight(0);
    locate(
      el.selectionStart === el.selectionEnd && !composing.current ? el.selectionStart : null,
    );
  }
  function choose(option: MentionOption) {
    if (query === null || cursor === null || !node.current) return;
    const before = text.slice(0, query.at) + prefix + option.value;
    const remaining = text.slice(cursor);
    const next = before + ' ' + remaining.replace(/^ /, '');
    pending.current = { next, pos: before.length + 1 };
    set(next);
    locate(null);
    onSelect?.(option);
  }
  return (
    <div className="ai-mentions">
      <textarea
        {...p}
        ref={node}
        className={cx('ai-mention-field', className)}
        maxLength={maxLength}
        disabled={locked}
        readOnly={readOnly}
        aria-autocomplete="list"
        aria-controls={id ? list : undefined}
        aria-activedescendant={id}
        value={text}
        onChange={(e) => {
          if (!locked && !readOnly) {
            set(e.currentTarget.value);
            update(e.currentTarget);
          }
        }}
        onClick={(e) => {
          onClick?.(e);
          update(e.currentTarget);
        }}
        onFocus={(e) => {
          onFocus?.(e);
          update(e.currentTarget);
        }}
        onBlur={(e) => {
          onBlur?.(e);
          locate(null);
          composing.current = false;
        }}
        onCompositionStart={(e) => {
          composing.current = true;
          locate(null);
          onCompositionStart?.(e);
        }}
        onCompositionEnd={(e) => {
          composing.current = false;
          update(e.currentTarget);
          onCompositionEnd?.(e);
        }}
        onKeyUp={(e) => {
          onKeyUp?.(e);
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) update(e.currentTarget);
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (
            e.defaultPrevented ||
            composing.current ||
            e.nativeEvent.isComposing ||
            e.keyCode === 229 ||
            !rows.length
          )
            return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            highlight((index + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            locate(null);
          } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            choose(rows[index]);
          }
        }}
      />
      {id && (
        <ul
          className="ai-mention-options"
          role="listbox"
          id={list}
          aria-label={cfg.locale === 'en-US' ? 'Suggestions' : '候选项'}
        >
          {rows.map((o, i) => (
            <li
              key={o.value}
              id={list + '-' + i}
              role="option"
              aria-selected={i === index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
            >
              {o.label ?? o.value}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
