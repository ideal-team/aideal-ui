import { useId, useState } from 'react'
import type { OrgRow } from './treeIndex.js'
import { rowWindow } from './rowWindow.js'

export function revealRow(index: number, size: number, top: number, viewport: number) {
  const start = index * size
  if (start < top) return start
  return Math.max(top, start + size - viewport)
}

export function TreeWindow({ rows, label }: { rows: readonly OrgRow[]; label: string }) {
  const prefix = useId()
  const [top, setTop] = useState(0)
  const [id, setId] = useState<string>()
  const height = 192, size = 32
  const win = rowWindow(rows.length, size, top, height)
  const active = Math.max(0, rows.findIndex(row => row.node.id === id))
  const mounted = active >= win.start && active < win.end
  return <div role="tree" aria-label={label} tabIndex={0}
    aria-activedescendant={mounted ? prefix + '-' + active : undefined}
    style={{ height, overflowY: 'auto' }} onScroll={e => setTop(e.currentTarget.scrollTop)}
    onKeyDown={e => {
      const keys: Record<string, number> = {
        Home: 0, End: rows.length - 1, ArrowDown: active + 1, ArrowUp: active - 1,
      }
      if (!Object.hasOwn(keys, e.key) || !rows.length) return
      e.preventDefault()
      const index = Math.max(0, Math.min(rows.length - 1, keys[e.key]))
      const box = e.currentTarget
      box.scrollTop = revealRow(index, size, box.scrollTop, height)
      setTop(box.scrollTop)
      setId(rows[index].node.id)
    }}>
    <div role="presentation" style={{ paddingTop: win.before, paddingBottom: win.after }}>
      {rows.slice(win.start, win.end).map(({ node, depth, position, siblings }, i) =>
        <div role="treeitem" key={node.id} id={prefix + '-' + (win.start + i)}
          aria-level={depth} aria-posinset={position} aria-setsize={siblings}
          style={{ height: size, background: win.start + i === active ? 'Highlight' : undefined,
            color: win.start + i === active ? 'HighlightText' : undefined,
            whiteSpace: 'nowrap', overflow: 'hidden' }}>{node.label}</div>)}
    </div>
  </div>
}
