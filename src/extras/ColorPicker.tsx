import { forwardRef, useEffect, useState, type ComponentPropsWithoutRef } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
import { useFieldRef } from '../controls/field';
import { useControllableState } from '../controls/useControllableState';

const hex = /^#[0-9A-Fa-f]{6}$/;
function normalize(value: string) {
  if (!hex.test(value)) throw new RangeError('Use #rrggbb for ColorPicker');
  return value.toLowerCase();
}
export interface ColorPickerProps
  extends Omit<
    ComponentPropsWithoutRef<'input'>,
    'type' | 'onChange' | 'value' | 'defaultValue' | 'children' | 'readOnly'
  > {
  value?: string;
  defaultValue?: string;
  onChange?: (hex: string) => void;
  presets?: readonly string[];
  showText?: boolean;
}
export const ColorPicker = forwardRef<HTMLInputElement, ColorPickerProps>(function ColorPicker(
  {
    value,
    defaultValue,
    onChange,
    showText = true,
    presets = [],
    disabled,
    className,
    form,
    ...p
  },
  ref,
) {
  const cfg = useConfig(),
    en = cfg.locale === 'en-US';
  const locked = disabled ?? cfg.disabled;
  const suggested = hex.test(cfg.tokens.primary) ? cfg.tokens.primary : '#1556c0';
  const [color, choose, reset] = useControllableState({
    value: value === undefined ? undefined : normalize(value),
    defaultValue: normalize(defaultValue ?? suggested),
    onChange: (c) => onChange?.(c),
  });
  const [edit, setEdit] = useState<{ base: string; text: string } | null>(null);
  const draft = edit?.base === color ? edit.text : null;
  useEffect(() => {
    setEdit(null);
  }, [color, showText, locked]);
  const node = useFieldRef(ref, (input) => {
    reset();
    setEdit(null);
    if (value !== undefined) input.value = color;
  });
  function pick(next: string) {
    if (locked) return;
    setEdit(null);
    choose(normalize(next));
  }
  function commit() {
    if (draft !== null && hex.test(draft)) pick(draft);
    setEdit(null);
  }
  return (
    <div className="ai-color">
      <input
        aria-label={en ? 'Color' : '颜色'}
        {...p}
        className={cx('ai-swatch', className)}
        disabled={locked}
        form={form}
        ref={node}
        value={color}
        type="color"
        onChange={(e) => pick(e.currentTarget.value)}
      />
      {showText && (
        <input
          className="ai-color-code"
          aria-label={en ? 'Hex code' : '十六进制色值'}
          disabled={locked}
          size={8}
          spellCheck={false}
          form={form}
          autoComplete="off"
          value={draft ?? color}
          aria-invalid={draft !== null && !hex.test(draft)}
          onChange={(e) => setEdit({ base: color, text: e.currentTarget.value })}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              setEdit(null);
            }
          }}
        />
      )}
      {Array.from(new Set(presets.map(normalize))).map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          aria-label={c}
          aria-pressed={c === color}
          disabled={locked}
          style={{ backgroundColor: c }}
          onClick={() => pick(c)}
        />
      ))}
    </div>
  );
});
