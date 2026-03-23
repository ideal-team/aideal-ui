export function calendarDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000'))
    throw RangeError('请输入完整日期')
  const parsed = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value)
    throw RangeError('日期不存在')
  return value
}

export function dateRange(from: string, to: string) {
  const start = calendarDay(from), end = calendarDay(to)
  if (end < start) throw RangeError('结束日不能早于开始日')
  return { start, end }
}

export function dayAt(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
  }).formatToParts(instant)
  const field = (name: string) => parts.find(p => p.type === name)!.value
  return [field('year').padStart(4, '0'), field('month'), field('day')].join('-')
}

export function CalendarRange({ value, onChange }: {
  value: [string, string]; onChange: (next: [string, string]) => void
}) {
  const [start, end] = value
  return <fieldset><legend>查询日期</legend>
    <label>开始日<input type="date" value={start} onChange={e => onChange([e.currentTarget.value, end])} /></label>
    <label>结束日<input type="date" value={end} onChange={e => onChange([start, e.currentTarget.value])} /></label>
  </fieldset>
}
