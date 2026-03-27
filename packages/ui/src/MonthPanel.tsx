import { useLayoutEffect, useRef, useState } from 'react'
import { calendarDay } from './calendarDate.js'
import { moveDay } from './Calendar.js'

export type CalendarProps = {
  today: string
  value: string | null
  onChange: (date: string) => void
  onPanelChange?: (month: string) => void
}

export function monthCells(day: string) {
  const month = calendarDay(day).slice(0, 7)
  const first = new Date(month + '-01T00:00:00Z')
  const padding = (first.getUTCDay() + 6) % 7
  first.setUTCMonth(first.getUTCMonth() + 1, 0)
  const length = first.getUTCDate()
  return Array.from({ length: padding + length }, (_, i) => i < padding
    ? null : month + '-' + String(i - padding + 1).padStart(2, '0'))
}

export function Calendar({ today, value, onChange, onPanelChange }: CalendarProps) {
  calendarDay(today)
  if (value !== null) calendarDay(value)
  const [current, setCurrent] = useState(value ?? today)
  const month = current.slice(0, 7)
  const target = useRef<HTMLButtonElement>(null)
  const moving = useRef(false)
  useLayoutEffect(() => {
    if (moving.current) { moving.current = false; target.current?.focus() }
  }, [current])
  function go(step: number) {
    let next: string
    try { next = moveDay(current, step) }
    catch { return }
    moving.current = true
    setCurrent(next)
    if (next.slice(0, 7) !== month) onPanelChange?.(next.slice(0, 7))
  }
  return <section aria-label="日历">
    <h3 aria-live="polite">{month}</h3>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
      {[...'一二三四五六日'].map(d => <span key={d}>周{d}</span>)}
      {monthCells(current).map((day, i) => day === null ? <span key={i} /> :
        <button type="button" key={day} ref={current === day ? target : undefined}
          aria-label={day} aria-current={today === day ? 'date' : undefined}
          aria-pressed={value === day} tabIndex={current === day ? 0 : -1}
          style={{ fontWeight: value === day ? 800 : 400,
            textDecoration: today === day ? 'underline' : undefined }}
          onClick={() => { setCurrent(day); onChange(day) }}
          onKeyDown={e => {
            const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
            if (Object.hasOwn(moves, e.key)) { e.preventDefault(); go(moves[e.key]) }
          }}>{Number(day.slice(-2))}</button>)}
    </div>
  </section>
}
