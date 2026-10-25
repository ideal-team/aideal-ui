import * as React from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
import { useFieldRef } from './field';
import { useControllableState } from './useControllableState';
import { Radio } from './Radio';

export type RateProps = Omit<
  React.ComponentPropsWithoutRef<'fieldset'>,
  'children' | 'onChange' | 'defaultValue'
> & {
  legend?: React.ReactNode;
  count?: number;
  value?: number;
  defaultValue?: number;
  allowClear?: boolean;
  /** Offer 0.5 increments as individually named radio options. */
  allowHalf?: boolean;
  required?: boolean;
  character?: React.ReactNode;
  tooltips?: readonly string[];
  onChange?: (score: number) => void;
  onHoverChange?: (score: number) => void;
};

export function Rate({
  value,
  defaultValue = 0,
  count = 5,
  allowClear = true,
  allowHalf = false,
  required,
  character = '★',
  tooltips,
  legend,
  className,
  disabled,
  name,
  form,
  onChange,
  onHoverChange,
  ...props
}: RateProps) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 100)
    throw RangeError('Rate count must be an integer from 1 to 100');
  const config = useConfig(),
    id = React.useId();
  const blocked = disabled ?? config.disabled;
  const zh = config.locale === 'zh-CN';
  const [raw, request, reset] = useControllableState({
    value,
    defaultValue,
    onChange: (next) => onChange?.(next),
  });
  function valid(value: number) {
    return value > 0 && value <= count && Number.isInteger(allowHalf ? 2 * value : value);
  }
  const score = valid(raw) ? raw : 0;
  const [preview, hover] = React.useState(0);
  const current = !blocked && valid(preview) ? preview : score;
  React.useEffect(() => {
    hover(0);
  }, [allowHalf, blocked, count]);
  const ref = useFieldRef<HTMLFieldSetElement>(null, () => {
    hover(0);
    reset();
  });
  function endPreview() {
    if (preview) {
      hover(0);
      onHoverChange?.(0);
    }
  }
  function option(n: number, half?: 'start' | 'end') {
    const text = zh ? n + ' 星' : n + (n === 1 ? ' star' : ' stars');
    const tip = tooltips?.[Math.ceil(n) - 1];
    return (
      <span
        key={n}
        data-half={half}
        data-score={n}
        data-active={current >= n || undefined}
        title={tip}
        onMouseEnter={() => {
          if (!blocked) {
            hover(n);
            onHoverChange?.(n);
          }
        }}
      >
        <Radio
          name={name || id}
          form={form}
          required={required}
          disabled={blocked}
          value={n}
          aria-label={tip ? text + ' · ' + tip : text}
          checked={n === score}
          onChange={(e) => {
            if (e.currentTarget.checked) request(n);
          }}
        >
          <span aria-hidden>{character}</span>
        </Radio>
      </span>
    );
  }
  return (
    <fieldset
      {...props}
      className={cx('ai-options', 'ai-rate', className)}
      ref={ref}
      disabled={blocked}
      form={form}
    >
      {legend != null && <legend>{legend}</legend>}
      <span className="ai-rate-track" onMouseLeave={endPreview} onKeyDown={endPreview}>
        {Array.from({ length: count }, (_, i) => {
          const n = i + 1;
          return allowHalf ? (
            <span key={n} className="ai-rate-pair">
              {option(n - 0.5, 'start')}
              {option(n, 'end')}
            </span>
          ) : (
            option(n)
          );
        })}
      </span>
      {allowClear && (
        <button
          type="button"
          disabled={blocked || !score}
          onClick={() => {
            hover(0);
            request(0);
          }}
        >
          {zh ? '清除评分' : 'Clear rating'}
        </button>
      )}
    </fieldset>
  );
}
