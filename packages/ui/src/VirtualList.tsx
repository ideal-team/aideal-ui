import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { heightIndex } from './heightIndex.js'

export type VirtualListHandle = { scrollToIndex: (i: number) => void; focus: () => void }
export type VirtualListProps<T> = {
  data: readonly T[]
  itemKey: (item: T) => string
  itemHeight: number
  height: number
  overscan?: number
  measure?: boolean
  'aria-label': string
  children: (item: T, index: number) => ReactNode
  listRef?: Ref<VirtualListHandle>
}

export function measuredSlice(offsets: readonly number[], top: number, height: number, buffer = 2) {
  if (!Number.isSafeInteger(buffer) || buffer < 0 || height <= 0 || !Number.isFinite(height))
    throw RangeError('窗口范围无效')
  const count = offsets.length - 1
  const y = Math.max(0, Math.min(top, offsets[count] - height))
  function first(match: (i: number) => boolean) {
    let lo = 0, hi = count
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (match(mid)) hi = mid
      else lo = mid + 1
    }
    return lo
  }
  const start = Math.max(0, first(i => offsets[i + 1] > y) - buffer)
  const end = Math.min(count, first(i => offsets[i] >= y + height) + buffer)
  return { start, end, before: offsets[start], after: offsets[count] - offsets[end] }
}

export function VirtualList<T>({ data, itemKey, itemHeight, height, overscan, measure, listRef,
  children, 'aria-label': label }: VirtualListProps<T>) {
  const box = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(0)
  const [sizes, setSizes] = useState(new Map<string, number>())
  const index = useMemo(() => heightIndex(data.map(row => {
    const id = itemKey(row)
    return { id, height: (measure && sizes.get(id)) || itemHeight }
  })), [data, itemKey, itemHeight, sizes, measure])
  const previous = useRef(index)
  const win = measuredSlice(index.offsets, top, height, overscan)
  useLayoutEffect(() => {
    const node = box.current!
    const y = index.restore(previous.current.anchor(top), top, height)
    previous.current = index
    if (y !== top) { node.scrollTop = y; setTop(node.scrollTop) }
  }, [index, height, top])
  useImperativeHandle(listRef, () => ({
    focus: () => box.current?.focus(),
    scrollToIndex(i) {
      if (!Number.isInteger(i) || i < 0 || i >= data.length) return
      const node = box.current!
      node.scrollTop = index.offsets[i]
      setTop(node.scrollTop)
    },
  }), [index, data.length])
  useLayoutEffect(() => {
    if (!measure || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const changes = entries.map(e => [(e.target as HTMLElement).dataset.item!,
        e.target.getBoundingClientRect().height] as const)
      setSizes(old => {
        let next = old
        for (const [id, h] of changes) {
          if (h <= 0 || old.get(id) === h) continue
          if (next === old) next = new Map(old)
          next.set(id, h)
        }
        return next
      })
    })
    for (const el of box.current!.children) if (el.hasAttribute('data-item')) observer.observe(el)
    return () => observer.disconnect()
  }, [measure, data, itemKey, win.start, win.end])
  return <div role="list" ref={box} aria-label={label} tabIndex={0}
    style={{ height, overflow: 'auto', overflowAnchor: 'none' }}
    onScroll={e => setTop(e.currentTarget.scrollTop)}>
    <div role="presentation" style={{ height: win.before }} />
    {data.slice(win.start, win.end).map((row, i) =>
      <div role="listitem" key={itemKey(row)} data-item={itemKey(row)}
        aria-posinset={win.start + i + 1} aria-setsize={data.length}
        style={measure ? { display: 'flow-root' } : { height: itemHeight, overflow: 'hidden' }}>
        {children(row, win.start + i)}
      </div>)}
    <div role="presentation" style={{ height: win.after }} />
  </div>
}
