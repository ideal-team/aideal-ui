import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { listenOutside } from './outsidePress.js'
import { trackLayer } from './placement.js'

export type TriggerProps = {
  label: string
  locked?: boolean
  children: (close: () => void) => ReactNode
}

export function Trigger({ label, children, locked }: TriggerProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const trigger = button.current!, layer = panel.current!
    const stop = trackLayer(trigger, layer)
    const outside = listenOutside([trigger, layer], () => { if (!locked) setOpen(false) })
    return () => { outside(); stop() }
  }, [open, locked])
  function close() { setOpen(false); button.current?.focus() }
  return <div onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      event.preventDefault()
      if (!locked) close()
    }
  }}>
    <button type="button" ref={button} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-disabled={locked} onClick={() => { if (!locked) setOpen(!open) }}>{label}</button>
    {open && <div role="group" aria-label={label} id={id} ref={panel}
      style={{ position: 'fixed', color: 'CanvasText', background: 'Canvas', padding: 12 }}>
      {children(close)}
    </div>}
  </div>
}

export type PopconfirmProps = { label: string; question: string; onConfirm: () => Promise<void> }
export function Popconfirm({ label, question, onConfirm }: PopconfirmProps) {
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  return <Trigger label={label} locked={pending}>{close =>
    <ConfirmBody question={question} pending={pending} close={close} run={async () => {
      if (busy.current) return
      busy.current = true
      setPending(true)
      try { await onConfirm(); close() }
      finally { busy.current = false; setPending(false) }
    }} />}</Trigger>
}

function ConfirmBody({ question, pending, close, run }: {
  question: string; pending: boolean; close: () => void; run: () => Promise<void>
}) {
  const [error, setError] = useState(false)
  return <>
    <p>{question}</p>
    <button type="button" disabled={pending} onClick={close}>取消</button>
    <button type="button" disabled={pending} onClick={() => {
      setError(false)
      void run().catch(() => setError(true))
    }}>{pending ? '处理中' : '确定'}</button>
    {error && <p role="alert">操作未确认，请核实后重试</p>}
  </>
}
