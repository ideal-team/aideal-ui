export function rowWindow(
  count: number, height: number, scrollTop: number, viewport: number, buffer = 2,
) {
  if (![count, buffer].every(n => Number.isSafeInteger(n) && n >= 0)
    || ![height, scrollTop, viewport].every(Number.isFinite)
    || height <= 0 || viewport < 0) throw RangeError('窗口参数无效')
  const top = Math.max(0, Math.min(scrollTop, count * height - viewport))
  const start = Math.max(0, Math.floor(top / height) - buffer)
  const end = Math.min(count, Math.ceil((top + viewport) / height) + buffer)
  return { start, end, before: start * height, after: (count - end) * height }
}
