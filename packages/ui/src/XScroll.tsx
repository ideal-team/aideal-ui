import type { CSSProperties, ReactNode } from 'react'

export function pinnedColumns(widths: readonly number[], count: number, viewport: number, reserve = 120) {
  if ([viewport, reserve, ...widths].some(n => !Number.isFinite(n) || n < 0))
    throw RangeError('列宽或视口无效')
  let total = 0, pinned = 0
  const styles = widths.map((width, index): CSSProperties => {
    const start = total
    total += width
    if (index >= count || total + reserve > viewport) return {}
    pinned = total
    return { position: 'sticky', insetInlineStart: start, background: 'Canvas', zIndex: 1 }
  })
  return { total, pinned, styles }
}

export function XScroll({ children, label, pinned = 0 }: {
  children: ReactNode; label: string; pinned?: number
}) {
  return <div role="region" aria-label={label} tabIndex={0}
    style={{ overflowX: 'auto', scrollPaddingInlineStart: pinned }}>{children}</div>
}
