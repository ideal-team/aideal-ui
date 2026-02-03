export type PaginationProps = {
  total: number
  current: number
  pageSize: number
  onChange: (page: number) => void
  disabled?: boolean
  label?: string
}

export function pageButtons(total: number, current: number, pageSize: number) {
  if (![total, current, pageSize].every(Number.isSafeInteger) || total < 0 || pageSize < 1)
    throw RangeError('分页参数无效')
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pages, Math.max(1, current))
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter(n => n >= 1 && n <= pages).sort((a, b) => a - b)
  return { pages, page, numbers }
}

export function Pagination({ total, current, pageSize, onChange, disabled, label = '分页' }: PaginationProps) {
  const { page, pages, numbers } = pageButtons(total, current, pageSize)
  return <nav aria-label={label}>
    <span>共 {total} 条</span>
    <button type="button" disabled={disabled || page === 1} onClick={() => onChange(page - 1)}>上一页</button>
    {numbers.map((n, i) => <span key={n}>
      {i > 0 && n - numbers[i - 1] > 1 && <span aria-hidden="true">…</span>}
      <button type="button" aria-label={'第 ' + n + ' 页'} disabled={disabled || !total}
        aria-current={page === n ? 'page' : undefined} onClick={() => { if (n !== page) onChange(n) }}>
        {n}
      </button>
    </span>)}
    <button type="button" disabled={disabled || page === pages} onClick={() => onChange(page + 1)}>下一页</button>
  </nav>
}
