import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { listenOutside } from './outsidePress.js'
import { trackLayer } from './placement.js'

export function nextMenuItem(current: number, delta: 1 | -1, length: number) {
  if (!length) return -1
  if (current < 0) return delta > 0 ? 0 : length - 1
  return (current + delta + length) % length
}

type PanelProps = { label: string; children: ReactNode }
type MenuAction = { label: string; run: () => void }

function Trigger({ label, children, mode }: PanelProps & { mode: 'tip' | 'pop' | 'menu' }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const tip = mode === 'tip', menu = mode === 'menu'
  useEffect(() => () => clearTimeout(timeout.current), [])
  useEffect(() => {
    if (!open || !button.current || !layer.current) return
    const panel = layer.current
    const stop = trackLayer(button.current, panel)
    const outside = listenOutside([button.current, panel], () => setOpen(false))
    if (menu) panel.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    return () => { stop(); outside() }
  }, [open, menu])
  function back() { setOpen(false); if (!tip) button.current?.focus() }
  return <div onPointerEnter={() => {
    if (tip) { clearTimeout(timeout.current); setOpen(true) }
  }} onPointerLeave={() => {
    if (tip && document.activeElement !== button.current)
      timeout.current = setTimeout(() => setOpen(false), 160)
  }} onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }} onKeyDown={e => {
    if (open && e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); back() }
    if (!menu || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
    e.preventDefault()
    if (!open) { setOpen(true); return }
    const items = Array.from(layer.current!.querySelectorAll<HTMLElement>('[role=menuitem]'))
    const index = items.findIndex(el => el === document.activeElement)
    items[nextMenuItem(index, e.key === 'ArrowDown' ? 1 : -1, items.length)]?.focus()
  }}>
    <button type="button" ref={button}
      aria-haspopup={menu ? 'menu' : undefined} aria-expanded={tip ? undefined : open}
      aria-controls={!tip && open ? id : undefined} aria-describedby={tip && open ? id : undefined}
      onFocus={() => { if (tip) { clearTimeout(timeout.current); setOpen(true) } }}
      onClick={() => setOpen(tip || !open)}>{label}</button>
    {open && <div ref={layer} id={id} style={{ position: 'fixed', background: 'Canvas' }}
      role={tip ? 'tooltip' : menu ? 'menu' : 'group'} aria-label={tip ? undefined : label}
      onClick={menu ? back : undefined}>{children}</div>}
  </div>
}

export function Tooltip(props: { label: string; children: string }) {
  return <Trigger {...props} mode="tip" />
}
export function Popover(props: PanelProps) { return <Trigger {...props} mode="pop" /> }
export function Dropdown({ label, items }: { label: string; items: readonly MenuAction[] }) {
  return <Trigger label={label} mode="menu">{items.map(item =>
    <button type="button" role="menuitem" key={item.label} tabIndex={-1}
      onClick={item.run}>{item.label}</button>)}</Trigger>
}
