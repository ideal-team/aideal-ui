import {useEffect,useState,type MouseEventHandler,type Ref} from 'react'
import {useConfig} from './config.js'
import {scheduleDelay,type DelayJob} from './motion.js'

type ButtonBase = {
  children:string
  variant?:'primary'|'secondary'|'danger'
  disabled?:boolean
  loading?:boolean
  delay?:number
}
type NativeAction = ButtonBase & {
  href?:never
  ref?:Ref<HTMLButtonElement>
} & (
  | {htmlType?:'button'|'submit'|'reset',onClick?:MouseEventHandler<HTMLButtonElement>,onAction?:never,onError?:never}
  | {htmlType?:'button',onAction:()=>Promise<void>,onError?:(error:unknown)=>void,onClick?:never}
)

type LinkAction = Omit<ButtonBase,'loading'|'delay'> & {
  href:string
  ref?:Ref<HTMLAnchorElement>
  onClick?:MouseEventHandler<HTMLAnchorElement>
  loading?:never
  delay?:never
  htmlType?:never
  onAction?:never
  onError?:never
}
export type ButtonProps = NativeAction | LinkAction

export function createActionGate() {
  let pending = false
  return {
    get busy(){return pending},
    async run(action:()=>Promise<void>) {
      if (pending) return false
      pending = true
      try { await action(); return true }
      finally { pending = false }
    }
  }
}

export function showAfterDelay(show:()=>void, delay:number, schedule:DelayJob=scheduleDelay) {
  return schedule(show,Math.max(0,delay))
}

export function Button(props:ButtonProps) {
  const cfg = useConfig()
  const [gate] = useState(createActionGate)
  const [pending,setPending] = useState(false)
  const [spinning,setSpinning] = useState(false)
  const [failed,setFailed] = useState(false)
  const {children,variant='secondary',delay=180} = props
  const busy = pending || !!props.loading
  const disabled = (props.disabled ?? cfg.disabled) || busy
  useEffect(()=>{
    if (!busy) { setSpinning(false); return }
    return showAfterDelay(()=>setSpinning(true),delay)
  },[busy,delay])
  const content = <>{busy && spinning && <span aria-hidden="true">⏳ </span>}{children}</>
  if (props.href !== undefined) {
    return <a className="ad-button" data-variant={variant} ref={props.ref}
      href={disabled ? undefined : props.href} role={disabled?'link':undefined}
      aria-disabled={disabled || undefined} tabIndex={disabled?-1:undefined}
      onClick={event=>{
        if (disabled) {event.preventDefault(); return}
        props.onClick?.(event)
      }}>{children}</a>
  }
  const {htmlType='button',onAction,onClick,onError} = props
  return <>
    <button type={htmlType} className="ad-button" data-variant={variant} ref={props.ref}
      disabled={disabled} aria-busy={busy || undefined}
      onClick={event=>{
        if (disabled || gate.busy) { event.preventDefault(); return }
        if (!onAction) { onClick?.(event); return }
        setPending(true)
        setFailed(false)
        void gate.run(onAction).catch(error=>{
          if (onError) onError(error)
          else setFailed(true)
        }).finally(()=>setPending(false))
      }}>{content}</button>
    {failed && <span role="alert">{cfg.locale.startsWith('zh')?'操作失败，请重试':'Action failed. Try again.'}</span>}
  </>
}
