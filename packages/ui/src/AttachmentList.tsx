import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { VirtualList } from './VirtualList.js'
import type { VirtualListHandle } from './VirtualList.js'
import { attachmentIndex } from './groupedList.js'

export type ListyRef = { scrollToFile: (id: string) => boolean }
export type ListyProps = {
  groups: Parameters<typeof attachmentIndex>[0]
  height: number; label: string; listRef?: Ref<ListyRef>
  renderFile: (id: string) => ReactNode
}

export function Listy({ groups, height, label, listRef, renderFile }: ListyProps) {
  const { rows, byFile } = useMemo(() => attachmentIndex(groups), [groups])
  const list = useRef<VirtualListHandle>(null)
  useImperativeHandle(listRef, () => ({
    scrollToFile(id) {
      const position = byFile.get(id)
      if (position === undefined || !list.current) return false
      list.current.scrollToIndex(position)
      return true
    },
  }), [byFile])
  return <VirtualList data={rows} aria-label={label} listRef={list} height={height}
    itemKey={row => row.kind + ':' + row.id} itemHeight={48} measure>
    {row => row.kind === 'group' ? <h3>{row.id}</h3> : renderFile(row.id)}
  </VirtualList>
}

export type InfiniteScrollProps = {
  cursor: string | null
  load: (cursor: string) => Promise<void>
  manual?: boolean
}

export function InfiniteScroll({ cursor, load, manual }: InfiniteScrollProps) {
  const button = useRef<HTMLButtonElement>(null)
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string>()
  const [finished, setFinished] = useState<string>()
  const start = useCallback(async () => {
    if (cursor === null || pending.current || cursor === finished) return
    pending.current = true
    setBusy(true)
    setFailed(undefined)
    try { await load(cursor); setFinished(cursor) }
    catch { setFailed(cursor) }
    finally { pending.current = false; setBusy(false) }
  }, [cursor, load, finished])
  useEffect(() => {
    if (manual || !button.current || busy || failed === cursor || finished === cursor
      || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) void start()
    })
    observer.observe(button.current)
    return () => observer.disconnect()
  }, [start, manual, busy, failed, finished, cursor])
  if (cursor === null) return <p role="status">已到末尾</p>
  return <button type="button" ref={button} disabled={busy || finished === cursor} onClick={start}>
    {busy ? '正在加载' : failed === cursor ? '加载失败，点击重试' : '加载更多'}
  </button>
}
