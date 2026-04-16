import { useLayoutEffect, useRef, useState } from 'react'
import { restoreFocus } from './focusStack.js'
import { placeLayer } from './placement.js'

type TourBox = { left: number; top: number; right: number; bottom: number }
export function tourRect(box: TourBox | null) {
  if (!box || box.right <= box.left || box.bottom <= box.top) return null
  return { left: box.left - 3, top: box.top - 3,
    width: box.right - box.left + 6, height: box.bottom - box.top + 6 }
}

export function Tour({ target, trigger, text, onExit }: {
  target: HTMLElement | null; trigger: HTMLElement | null; text: string; onExit: () => void
}) {
  const ring = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const [missing, setMissing] = useState(!target)
  useLayoutEffect(() => {
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing) {
        e.preventDefault()
        onExit()
      }
    }
    document.addEventListener('keydown', exit)
    return () => document.removeEventListener('keydown', exit)
  }, [onExit])
  useLayoutEffect(() => () => { restoreFocus(trigger) }, [trigger])
  useLayoutEffect(() => {
    const outline = ring.current!, tip = panel.current!
    let frame = 0, absent: boolean | undefined
    function update() {
      const box = target?.isConnected ? target.getBoundingClientRect() : null
      const halo = tourRect(box)
      const size = { width: tip.offsetWidth, height: tip.offsetHeight }
      const view = { width: innerWidth, height: innerHeight }
      if (absent !== !halo) { absent = !halo; setMissing(absent) }
      outline.hidden = !halo
      if (halo && box) {
        const p = placeLayer(box, size, view)
        for (const [name, n] of Object.entries(halo)) outline.style.setProperty(name, n + 'px')
        tip.style.left = p.left + 'px'
        tip.style.top = p.top + 'px'
      } else {
        tip.style.left = tip.style.top = '0px'
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(frame)
  }, [target])
  return <>
    <div ref={ring} aria-hidden="true" style={{ position: 'fixed', pointerEvents: 'none',
      outline: '2px solid var(--ad-accent, blue)' }} />
    <aside ref={panel} aria-label="操作引导" style={{ position: 'fixed', background: 'Canvas',
      color: 'CanvasText', maxWidth: 'min(24rem, 100vw)', maxHeight: '100vh', overflow: 'auto' }}>
      <p role="status">{missing ? '当前目标不可用' : text}</p>
      <button type="button" onClick={onExit}>退出引导</button>
    </aside>
  </>
}
