import { useId } from 'react'
import { calendarDay } from './calendarDate.js'

export type DatePickerProps = {
  label: string
  value: string | null
  onChange: (next: string | null) => void
  disabled?: boolean
}
export type TimePickerProps = DatePickerProps & { showSecond?: boolean }
export type RangePickerProps = {
  label: string
  value: [string | null, string | null]
  onChange: (range: [string | null, string | null]) => void
  disabled?: boolean
}

export function clockValue(value: string, seconds = false) {
  const format = seconds ? /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/ : /^([01]\d|2[0-3]):[0-5]\d$/
  if (!format.test(value)) throw RangeError('钟点无效')
  return value
}

function DayInput({ label, value, onChange, disabled }: DatePickerProps) {
  return <label>{label}
    <input type="date" value={value === null ? '' : calendarDay(value)} disabled={disabled}
      onChange={e => onChange(e.currentTarget.value || null)} />
  </label>
}

export function TimePicker({ label, value, onChange, disabled, showSecond = false }: TimePickerProps) {
  return <label>{label}
    <input type="time" value={value === null ? '' : clockValue(value, showSecond)}
      step={showSecond ? 1 : 60} disabled={disabled}
      onChange={e => onChange(e.currentTarget.value || null)} />
  </label>
}

export function RangePicker({ label, value, onChange, disabled }: RangePickerProps) {
  const id = useId()
  const [start, end] = value
  const wrong = start !== null && end !== null && end < start
  return <fieldset disabled={disabled} aria-describedby={wrong ? id : undefined}>
    <legend>{label}</legend>
    <DayInput label="开始日" value={start} onChange={day => onChange([day, end])} />
    <DayInput label="结束日" value={end} onChange={day => onChange([start, day])} />
    {wrong && <span role="alert" id={id}>结束日不能早于开始日</span>}
  </fieldset>
}

export const DatePicker = Object.assign(DayInput, { RangePicker })
