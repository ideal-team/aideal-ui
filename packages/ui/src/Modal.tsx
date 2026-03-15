import { useId, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { restoreFocus } from './focusStack.js'
import { lockScroll } from './scrollLock.js'

export type ModalProps = { open: boolean; title: string; children: ReactNode; onClose: () => void }

export function requestDialogClose(
  event: { preventDefault(): void; stopPropagation(): void }, close: () => void,
) {
  event.preventDefault()
  event.stopPropagation()
  close()
}

function DialogSurface({ open, title, children, onClose, side }: ModalProps & { side: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useLayoutEffect(() => {
    const node = ref.current
    if (!open || !node) return
    const doc = node.ownerDocument
    const before = doc.activeElement
    node.showModal()
    const unlock = lockScroll(doc)
    return () => {
      node.close()
      unlock()
      if (before instanceof HTMLElement) restoreFocus(before)
    }
  }, [open])
  if (!open) return null
  return <dialog ref={ref} aria-labelledby={titleId}
    style={side ? { marginInlineEnd: 0, marginBlock: 0, height: '100%', boxSizing: 'border-box' } : undefined}
    onCancel={event => requestDialogClose(event, onClose)}>
    <h2 id={titleId}>{title}</h2>
    <button type="button" onClick={onClose}>关闭{title}</button>
    {children}
  </dialog>
}

export function Modal(props: ModalProps) { return <DialogSurface {...props} side={false} /> }
export function Drawer(props: ModalProps) { return <DialogSurface {...props} side /> }
