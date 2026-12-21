import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useClientLayoutEffect, useFieldRef } from './field';
import { useControllableState } from './useControllableState';

type TextNode = HTMLInputElement | HTMLTextAreaElement;
type TextOptions<E extends TextNode> = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (next: string) => void;
  onPressEnter?: React.KeyboardEventHandler<E>;
  onClear?: () => void;
  allowClear?: boolean;
  clearLabel?: string;
  showCount?: boolean;
  size?: 'small' | 'middle' | 'large';
  status?: 'error' | 'warning';
  variant?: 'outlined' | 'borderless' | 'filled' | 'underlined';
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
};
type TextProps<E extends TextNode, P> = Omit<P, keyof TextOptions<E> | 'children'> &
  TextOptions<E>;
export type InputProps = Omit<
  TextProps<HTMLInputElement, React.ComponentPropsWithoutRef<'input'>>,
  'type'
> & {
  type?: 'text' | 'tel' | 'password' | 'email' | 'url' | 'search';
  htmlSize?: number;
};
export type TextAreaProps = TextProps<
  HTMLTextAreaElement,
  React.ComponentPropsWithoutRef<'textarea'>
> & {
  autoSize?: boolean | { minRows?: number; maxRows?: number };
};

function useText<
  E extends TextNode,
  P extends TextOptions<E> &
    Omit<React.HTMLAttributes<E>, 'prefix' | 'onChange'> & {
      disabled?: boolean;
      maxLength?: number;
      readOnly?: boolean;
      onChange?: React.ChangeEventHandler<E>;
    },
>(props: P, forwarded: React.ForwardedRef<E>) {
  const {
    value,
    defaultValue = '',
    onValueChange,
    onPressEnter,
    onClear,
    allowClear,
    clearLabel,
    showCount,
    size,
    status,
    variant = 'outlined',
    prefix,
    suffix,
    disabled,
    className,
    style,
    onChange,
    onKeyDown,
    onBlur,
    onCompositionStart,
    onCompositionEnd,
    ...native
  } = props;
  const config = useConfig();
  const blocked = disabled ?? config.disabled;
  const countId = React.useId();
  const initial = React.useRef(defaultValue);
  const composing = React.useRef(false);
  const [text, request, reset] = useControllableState<string>({
    value,
    defaultValue,
    onChange: (next) => onValueChange?.(next),
  });
  const ref = useFieldRef(forwarded, (node) => {
    composing.current = false;
    reset();
    node.value = value ?? initial.current;
  });
  const attrs = {
    ...native,
    disabled: blocked,
    value: text,
    ref,
    'aria-invalid': props['aria-invalid'] ?? (status === 'error' || undefined),
    'aria-describedby': cx(props['aria-describedby'], showCount && countId) || undefined,
    onChange(event: React.ChangeEvent<E>) {
      if (blocked || native.readOnly) return;
      request(event.currentTarget.value);
      onChange?.(event);
    },
    onKeyDown(event: React.KeyboardEvent<E>) {
      onKeyDown?.(event);
      if (blocked || event.defaultPrevented || event.repeat || event.key !== 'Enter') return;
      if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
      onPressEnter?.(event);
    },
    onCompositionStart(event: React.CompositionEvent<E>) {
      composing.current = true;
      onCompositionStart?.(event);
    },
    onCompositionEnd(event: React.CompositionEvent<E>) {
      composing.current = false;
      onCompositionEnd?.(event);
    },
    onBlur(event: React.FocusEvent<E>) {
      composing.current = false;
      onBlur?.(event);
    },
  };
  const wrap = (control: React.ReactNode) => (
    <span
      className={cx('ai-text-field', className)}
      style={style}
      data-disabled={blocked || undefined}
      data-size={size ?? config.size}
      data-status={status}
      data-variant={variant}
    >
      {prefix != null && <span>{prefix}</span>}
      {control}
      {allowClear && !blocked && !native.readOnly && text !== '' && (
        <button
          type="button"
          className="ai-text-clear"
          aria-label={clearLabel ?? (config.locale === 'zh-CN' ? '清空' : 'Clear')}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            request('');
            onClear?.();
            ref.current?.focus();
          }}
        >
          ×
        </button>
      )}
      {suffix != null && <span>{suffix}</span>}
      {showCount && (
        <span className="ai-text-count" id={countId}>
          {text.length}
          {native.maxLength !== undefined && ' / ' + native.maxLength}
        </span>
      )}
    </span>
  );
  return { attrs, wrap, ref, text };
}

const InputControl = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { htmlSize, ...props },
  forwarded,
) {
  const { wrap, attrs } = useText<HTMLInputElement, typeof props>(props, forwarded);
  return wrap(<input {...attrs} size={htmlSize} />);
});

export const TextArea: React.ForwardRefExoticComponent<
  TextAreaProps & React.RefAttributes<HTMLTextAreaElement>
> = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { autoSize, ...props },
  forwarded,
) {
  const { wrap, attrs, ref, text } = useText<HTMLTextAreaElement, typeof props>(props, forwarded);
  const limits = typeof autoSize === 'object' ? autoSize : {};
  const min = Math.max(1, limits.minRows ?? props.rows ?? 1);
  const max = Math.max(min, limits.maxRows ?? Infinity);
  const enabled = !!autoSize;
  useClientLayoutEffect(() => {
    const node = ref.current;
    if (!enabled || !node) return;
    const original = {
      height: node.style.height,
      overflowY: node.style.overflowY,
      resize: node.style.resize,
    };
    let width = -1;
    const measure = () => {
      const bounds = node.getBoundingClientRect();
      if (bounds.width === width) return;
      width = bounds.width;
      const line = parseFloat(getComputedStyle(node).lineHeight);
      if (!line || !width) return;
      // The textarea itself has no border or padding. The wrapper owns both.
      node.style.height = '0px';
      node.style.resize = 'none';
      node.style.overflowY = 'hidden';
      const content = node.scrollHeight;
      node.style.height = Math.ceil(Math.max(min * line, Math.min(max * line, content))) + 'px';
      if (content > Math.ceil(max * line)) node.style.overflowY = 'auto';
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => {
      observer?.disconnect();
      Object.assign(node.style, original);
    };
  }, [ref, enabled, min, max, text, props.size, props.placeholder]);
  return wrap(<textarea {...attrs} />);
});
export const Input: React.ForwardRefExoticComponent<
  InputProps & React.RefAttributes<HTMLInputElement>
> & { TextArea: typeof TextArea } = Object.assign(InputControl, { TextArea });
