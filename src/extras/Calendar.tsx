import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useControllableState } from '../controls/useControllableState';
import { civilDay, checkBounds } from './date';

const step = 86400000;
const firstDay = civilDay('0001-01-01'),
  lastDay = civilDay('9999-12-31');
function iso(n: number) {
  return new Date(n * step).toISOString().slice(0, 10);
}
function weekIndex(n: number, first: number) {
  return (new Date(n * step).getUTCDay() - first + 7) % 7;
}
function monthStep(n: number, delta: number) {
  const at = new Date(n * step);
  const d = at.getUTCDate();
  at.setUTCMonth(at.getUTCMonth() + delta + 1, 0);
  at.setUTCDate(Math.min(d, at.getUTCDate()));
  return at.getTime() / step;
}
export interface CalendarProps
  extends Omit<ComponentPropsWithoutRef<'section'>, 'children' | 'onChange' | 'defaultValue'> {
  /** Explicit local date chosen by the host. This keeps SSR and hydration identical. */
  today: string;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (date: string) => void;
  onPanelChange?: (month: string) => void;
  disabledDate?: (date: string) => boolean;
  min?: string;
  max?: string;
  firstDayOfWeek?: 0 | 1;
  cellRender?: (date: string) => ReactNode;
  disabled?: boolean;
}

export function Calendar({
  today,
  value,
  defaultValue = null,
  onChange,
  onPanelChange,
  disabledDate,
  min,
  max,
  firstDayOfWeek,
  cellRender,
  disabled,
  className,
  ...p
}: CalendarProps) {
  const cfg = useConfig();
  const en = cfg.locale === 'en-US',
    rtl = cfg.direction === 'rtl',
    locked = disabled ?? cfg.disabled;
  const first = firstDayOfWeek ?? (en ? 0 : 1);
  const [selected, choose] = useControllableState({
    value,
    defaultValue,
    onChange: (v) => {
      if (v !== null) onChange?.(v);
    },
  });
  const todayDay = civilDay(today);
  checkBounds(min, max);
  const selectedDay = selected === null ? null : civilDay(selected);
  const [cursor, setCursor] = useState(selectedDay ?? todayDay);
  const focusNext = useRef(false);
  const table = useRef<HTMLTableElement>(null);
  useEffect(() => {
    if (focusNext.current) {
      focusNext.current = false;
      table.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
    }
  }, [cursor]);
  useEffect(() => {
    if (selectedDay !== null) setCursor(selectedDay);
  }, [selectedDay]);
  const month = iso(cursor).slice(0, 7);
  const start = civilDay(month + '-01');
  const limit = monthStep(start, 1);
  const before = weekIndex(start, first);
  const rows = Math.ceil((limit - start + before) / 7);
  const title = new Intl.DateTimeFormat(cfg.locale, {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(start * step);
  const names = en
    ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    : ['日', '一', '二', '三', '四', '五', '六'];
  function move(next: number, focus: boolean) {
    if (next === cursor || next < firstDay || next > lastDay) return;
    focusNext.current = focus;
    setCursor(next);
    const changed = iso(next).slice(0, 7);
    if (changed !== month) onPanelChange?.(changed);
  }
  function key(e: KeyboardEvent<HTMLButtonElement>, n: number) {
    if (e.altKey || e.ctrlKey || e.metaKey || locked) return;
    const i = weekIndex(n, first);
    const dest: Record<string, number> = {
      ArrowLeft: n + (rtl ? 1 : -1),
      ArrowRight: n + (rtl ? -1 : 1),
      ArrowUp: n - 7,
      ArrowDown: n + 7,
      Home: n - i,
      End: n + 6 - i,
      PageUp: monthStep(n, -1),
      PageDown: monthStep(n, 1),
    };
    if (!Object.hasOwnProperty.call(dest, e.key)) return;
    e.preventDefault();
    move(dest[e.key], true);
  }
  return (
    <section {...p} className={cx('ai-calendar', className)}>
      <header>
        <button
          type="button"
          disabled={locked || start === firstDay}
          onClick={() => move(monthStep(cursor, -1), false)}
        >
          {en ? 'Previous month' : '上月'}
        </button>
        <strong aria-live="polite">{title}</strong>
        <button
          type="button"
          disabled={locked || limit > lastDay}
          onClick={() => move(monthStep(cursor, 1), false)}
        >
          {en ? 'Next month' : '下月'}
        </button>
      </header>
      <table role="grid" aria-label={title} ref={table}>
        <thead>
          <tr>
            {names.map((_, i) => (
              <th key={i} scope="col">
                {names[(first + i) % 7]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>
              {names.map((_, c) => {
                const n = start + r * 7 + c - before;
                if (n < start || n >= limit) return <td key={c} />;
                const date = iso(n);
                const blocked = Boolean(
                  locked || (min && date < min) || (max && date > max) || disabledDate?.(date),
                );
                return (
                  <td key={date} aria-selected={n === selectedDay}>
                    <button
                      type="button"
                      disabled={locked}
                      aria-current={n === todayDay ? 'date' : undefined}
                      aria-label={date}
                      aria-disabled={blocked}
                      tabIndex={n === cursor ? 0 : -1}
                      onKeyDown={(e) => key(e, n)}
                      onFocus={() => move(n, false)}
                      onClick={() => {
                        if (!blocked) {
                          move(n, false);
                          choose(date);
                        }
                      }}
                    >
                      {n - start + 1}
                      {cellRender?.(date)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
