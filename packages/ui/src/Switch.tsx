import {useState,type Ref} from 'react'
import {useConfig} from './config.js'
import {useControllableState} from './controlledState.js'
import {useLatestRequest} from './latestRequest.js'

export type SwitchProps = {
  label:string
  checked?:boolean
  defaultChecked?:boolean
  disabled?:boolean
  onChange?:(checked:boolean)=>void
  save?:(checked:boolean,signal:AbortSignal)=>Promise<void>
  optimistic?:boolean
  id?:string
  ref?:Ref<HTMLButtonElement>
}
export function switchDisplay(confirmed:boolean,goal:boolean|undefined,optimistic:boolean) {
  return optimistic ? (goal ?? confirmed) : confirmed
}
export function Switch({label,checked,defaultChecked=false,onChange,disabled,save,optimistic=false,id,ref}:SwitchProps) {
  const config = useConfig()
  const [confirmed,change] = useControllableState(checked,defaultChecked,onChange)
  const [goal,setGoal] = useState<boolean>()
  const [failed,setFailed] = useState(false)
  const tasks = useLatestRequest<boolean>()
  const busy = goal !== undefined
  const current = switchDisplay(confirmed,goal,optimistic)
  const blocked = (disabled ?? config.disabled) || (busy && !optimistic)
  function toggle() {
    if (blocked) return
    const next = !current
    setFailed(false)
    if (!save) { change(next); return }
    setGoal(next)
    void tasks.run(async signal=>{await save(next,signal);return next},
      result=>{setGoal(undefined);change(result)},
      ()=>{setGoal(undefined);setFailed(true)})
  }
  return <>
    <button type="button" role="switch" id={id} ref={ref} aria-checked={current}
      aria-busy={busy || undefined} disabled={disabled ?? config.disabled}
      aria-disabled={blocked || undefined} onClick={toggle}>
      {label}<span aria-hidden="true">{current ? ' ●' : ' ○'}</span>
    </button>
    {failed && <span role="alert">{config.locale.startsWith('zh')?'设置保存失败，请重新确认':'Save failed. Check the setting.'}</span>}
  </>
}
