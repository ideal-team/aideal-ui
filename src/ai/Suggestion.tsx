import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

export interface PromptItem {
  key: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
}
export interface PromptsProps {
  items: readonly PromptItem[];
  onItemClick: (item: PromptItem) => void;
  label?: string;
  disabled?: boolean;
  vertical?: boolean;
  className?: string;
}

export const Prompts = forwardRef<HTMLUListElement, PromptsProps>(function Prompts(
  { items, onItemClick, label, disabled, vertical, className },
  ref,
) {
  const config = useConfig();
  return (
    <ul
      ref={ref}
      className={cx('ai-prompts', className)}
      data-vertical={vertical}
      aria-label={label ?? (config.locale === 'en-US' ? 'Prompts' : '提问模板')}
    >
      {items.map((item) => (
        <li key={item.key}>
          <button
            type="button"
            disabled={item.disabled || (disabled ?? config.disabled)}
            onClick={() => onItemClick(item)}
          >
            {item.icon != null && <span aria-hidden="true">{item.icon}</span>}
            {item.label}
            {item.description && <small>{item.description}</small>}
          </button>
        </li>
      ))}
    </ul>
  );
});

export interface SuggestionItem {
  value: string;
  label: string;
  disabled?: boolean;
}
export type SuggestionBindings = Pick<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  | 'onKeyDown'
  | 'onCompositionStart'
  | 'onCompositionEnd'
  | 'onBlur'
  | 'aria-controls'
  | 'aria-autocomplete'
  | 'aria-activedescendant'
  | 'aria-haspopup'
>;
export interface SuggestionProps {
  items: readonly SuggestionItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (value: string, item: SuggestionItem) => void;
  children: (bindings: SuggestionBindings) => ReactNode;
  label?: string;
  className?: string;
  disabled?: boolean;
}

/** A controlled, flat list bound to one textarea. The caller owns filtering and trigger detection. */
export function Suggestion({
  items,
  open,
  onOpenChange,
  onSelect,
  children,
  label,
  className,
  disabled,
}: SuggestionProps) {
  const config = useConfig();
  const id = useId();
  const composing = useRef(false);
  const [cursor, setCursor] = useState<string>();
  const visible = open && !(disabled ?? config.disabled) && items.length > 0;
  const enabled = items.filter((item) => !item.disabled);
  const position = Math.max(
    0,
    enabled.findIndex((item) => item.value === cursor),
  );
  const selected = enabled[position];
  const activeId = visible && selected ? id + '-' + items.indexOf(selected) : undefined;

  useEffect(() => {
    if (!visible) setCursor(undefined);
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' });
  }, [visible, activeId]);

  function close() {
    setCursor(undefined);
    if (open) onOpenChange(false);
  }
  function select(item: SuggestionItem) {
    if (item.disabled || !visible || composing.current) return;
    onSelect(item.value, item);
    close();
  }
  const bindings: SuggestionBindings = {
    'aria-autocomplete': 'list',
    'aria-haspopup': 'listbox',
    'aria-controls': visible ? id : undefined,
    'aria-activedescendant': activeId,
    onCompositionStart() {
      composing.current = true;
    },
    onCompositionEnd() {
      composing.current = false;
    },
    onBlur() {
      composing.current = false;
      close();
    },
    onKeyDown(event) {
      if (
        !visible ||
        event.defaultPrevented ||
        composing.current ||
        event.nativeEvent.isComposing ||
        event.keyCode === 229 ||
        event.shiftKey ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      switch (event.key) {
        case 'Escape':
          event.preventDefault();
          close();
          return;
        case 'ArrowDown':
        case 'ArrowUp': {
          event.preventDefault();
          const length = enabled.length;
          const next = position + (event.key === 'ArrowDown' ? 1 : -1);
          if (length) setCursor(enabled[(next + length) % length].value);
          return;
        }
        case 'Enter':
          event.preventDefault();
          if (selected && !event.repeat) select(selected);
      }
    },
  };
  return (
    <div className={cx('ai-suggestion', className)}>
      {children(bindings)}
      {visible && (
        <ul
          id={id}
          role="listbox"
          aria-label={label ?? (config.locale === 'en-US' ? 'Suggestions' : '补全建议')}
        >
          {items.map((item, index) => (
            <li
              id={id + '-' + index}
              key={item.value}
              role="option"
              aria-selected={selected === item}
              aria-disabled={item.disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(item)}
            >
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
