export function pageRows<T>(
  rows: readonly T[], keep: (row: T) => boolean,
  compare: (a: T, b: T) => number, requested: number, size: number,
) {
  if (!Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(requested))
    throw RangeError('页码或页容量无效')
  const matches = rows.filter(keep).sort(compare)
  const total = matches.length
  const pages = Math.max(1, Math.ceil(total / size))
  const page = Math.min(pages, Math.max(1, requested))
  const start = (page - 1) * size
  return { page, pages, total, rows: matches.slice(start, start + size) }
}
