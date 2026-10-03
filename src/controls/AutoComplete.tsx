import * as React from 'react';
import { useConfig } from '../theme';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';
import { Input, type InputProps } from './Input';
export interface CompletionOption {
  value: string;
  label?: string;
  disabled?: boolean;
}
export type AutoCompleteProps = Omit<
  InputProps,
  | 'role'
  | 'onChange'
  | 'onValueChange'
  | 'onSelect'
  | 'onSearch'
  | 'onPressEnter'
  | 'type'
  | 'list'
> & {
  options: readonly CompletionOption[];
  onChange?: (text: string) => void;
  onSelect?: (value: string, option: CompletionOption) => void;
  onSearch?: (query: string) => void;
  filterOption?: false | ((text: string, option: CompletionOption) => boolean);
};
const match = (query: string, o: CompletionOption) =>
  (o.value + ' ' + (o.label ?? '')).toLowerCase().includes(query.toLowerCase());

export const AutoComplete = React.forwardRef<HTMLInputElement, AutoCompleteProps>(
  function AutoComplete(
    {
      value,
      defaultValue = '',
      options,
      onChange,
      onSelect,
      onSearch,
      disabled,
      filterOption = match,
      onFocus,
      onBlur,
      onKeyDown,
      onCompositionStart,
      onCompositionEnd,
      ...props
    },
    forwarded,
  ) {
    const config = useConfig();
    const blocked = (disabled ?? config.disabled) || props.readOnly;
    const [show, toggle] = React.useState(false);
    const [active, highlight] = React.useState<string | null>(null);
    const composing = React.useRef(false);
    const trailing = React.useRef<
      { text: string; timer: ReturnType<typeof setTimeout> } | undefined
    >(undefined);
    const forgetTrailing = React.useCallback(() => {
      if (trailing.current) clearTimeout(trailing.current.timer);
      trailing.current = undefined;
    }, []);
    const id = React.useId();
    const close = React.useCallback(() => {
      forgetTrailing();
      highlight(null);
      toggle(false);
    }, [forgetTrailing]);
    React.useEffect(() => {
      if (blocked) {
        composing.current = false;
        close();
      }
      return forgetTrailing;
    }, [blocked, close, forgetTrailing]);
    const [text, request, reset] = useControllableState({
      value,
      defaultValue,
      onChange: (s) => onChange?.(s),
    });
    const input = useFieldRef<HTMLInputElement>(forwarded, () => {
      composing.current = false;
      reset();
      close();
    });
    const list = filterOption === false ? options : options.filter((x) => filterOption(text, x));
    const open = !!(show && !blocked && list.length);
    const idx = open ? list.findIndex((x) => x.value === active && !x.disabled) : -1;
    const activeId = idx >= 0 ? id + '-' + idx : undefined;
    const select = (o: CompletionOption) => {
      if (blocked || o.disabled) return;
      request(o.value);
      onSelect?.(o.value, o);
      close();
    };
    React.useEffect(() => {
      if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' });
    }, [activeId]);
    return (
      <span className="ai-complete">
        <Input
          {...props}
          disabled={disabled}
          value={text}
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          ref={input}
          onFocus={(e) => {
            onFocus?.(e);
            if (!blocked) toggle(true);
          }}
          onBlur={(e) => {
            composing.current = false;
            close();
            onBlur?.(e);
          }}
          onCompositionStart={(e) => {
            composing.current = true;
            close();
            onCompositionStart?.(e);
          }}
          onCompositionEnd={(e) => {
            composing.current = false;
            const next = e.currentTarget.value;
            onCompositionEnd?.(e);
            if (!blocked) {
              // Some event sequences deliver a matching input just after compositionend.
              // Suppress only that first search until the timer runs, never the value update.
              forgetTrailing();
              trailing.current = { text: next, timer: setTimeout(forgetTrailing, 0) };
              onSearch?.(next);
              toggle(true);
            }
          }}
          onValueChange={(s) => {
            const duplicate = trailing.current?.text === s;
            forgetTrailing();
            request(s);
            highlight(null);
            if (!composing.current) {
              toggle(true);
              if (!duplicate) onSearch?.(s);
            }
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (
              blocked ||
              e.defaultPrevented ||
              composing.current ||
              e.nativeEvent.isComposing ||
              e.keyCode === 229
            )
              return;
            if (open && e.key === 'Escape') {
              e.preventDefault();
              close();
            }
            if (e.key === 'Enter' && idx >= 0) {
              e.preventDefault();
              select(list[idx]);
            }
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) {
              e.preventDefault();
              toggle(true);
              const dir = e.key === 'ArrowDown' ? 1 : -1;
              let i = idx < 0 ? (dir > 0 ? -1 : 0) : idx;
              for (let j = 0; j < list.length; j++) {
                i = (i + dir + list.length) % list.length;
                if (!list[i].disabled) {
                  highlight(list[i].value);
                  break;
                }
              }
            }
          }}
        />
        {open && (
          <span
            role="listbox"
            id={id}
            className="ai-complete-list"
            aria-label={config.locale === 'zh-CN' ? '候选项' : 'Suggestions'}
          >
            {list.map((o, i) => (
              <span
                key={o.value}
                role="option"
                id={id + '-' + i}
                aria-selected={i === idx}
                aria-disabled={o.disabled}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(o)}
              >
                {o.label ?? o.value}
              </span>
            ))}
          </span>
        )}
      </span>
    );
  },
);
