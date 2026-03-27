import { calendarDay } from './calendarDate.js'

export function moveDay(day: string, step: number) {
  if (!Number.isSafeInteger(step)) throw RangeError('天数应为整数')
  const instant = new Date(calendarDay(day) + 'T00:00:00Z')
  instant.setUTCDate(instant.getUTCDate() + step)
  return calendarDay(instant.toISOString().slice(0, 10))
}

export function monthCache<T>(load: (month: string) => Promise<T>) {
  const cache = new Map<string, Promise<T>>()
  return {
    read(day: string) {
      const key = calendarDay(day).slice(0, 7)
      const pending = cache.get(key)
      if (pending) return pending
      const request = Promise.resolve().then(() => load(key))
      cache.set(key, request)
      void request.catch(() => {
        if (cache.get(key) === request) cache.delete(key)
      })
      return request
    },
    clear: (month: string) => cache.delete(month),
  }
}
