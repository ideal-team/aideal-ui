import {useRef,useState} from 'react'
import {useConfig} from './config.js'

export type Limits = readonly [number,number]
export function snapMark(value:number,max:number,step:number) {
  if (![value,max,step].every(Number.isFinite) || max<=0 || step<=0) throw new RangeError('刻度无效')
  return Math.max(0,Math.min(max,Math.round(value/step)*step))
}
export function adjustLimits(range:Limits,index:0|1,raw:number,max:number):Limits {
  const n = snapMark(raw,max,1)
  return index===0 ? [Math.min(n,range[1]),range[1]] : [range[0],Math.max(n,range[0])]
}
export function commitDraft<T>(draft:{current:T|undefined},send:(value:T)=>void) {
  const next = draft.current
  draft.current = undefined
  if (next !== undefined) send(next)
}
type SliderProps = {label:string,value:Limits,max:number,onCommit:(value:Limits)=>void}
export function Slider({label,value,max,onCommit}:SliderProps) {
  const config = useConfig()
  const draft = useRef<Limits|undefined>(undefined)
  const [preview,setPreview] = useState<Limits>()
  const shown = preview ?? value
  function finish() {
    setPreview(undefined)
    commitDraft(draft,next=>{
      if (next[0]!==value[0] || next[1]!==value[1]) onCommit(next)
    })
  }
  return <fieldset disabled={config.disabled}><legend>{label}</legend>
    {([0,1] as const).map(i=><label key={i}>{i===0?'最低':'最高'} {shown[i]}
      <input type="range" min={0} max={max} step={1} value={shown[i]}
        onChange={e=>{
          draft.current = adjustLimits(draft.current ?? value,i,e.currentTarget.valueAsNumber,max)
          setPreview(draft.current)
        }}
        onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerUp={finish} onBlur={finish} onKeyUp={finish}
        onPointerCancel={()=>{draft.current=undefined;setPreview(undefined)}}/>
    </label>)}
  </fieldset>
}
export function Rate({value,label,onChange}:{value:number,label:string,onChange:(n:number)=>void}) {
  const config = useConfig()
  return <label>{label}<input type="range" min={0} max={5} step={0.5}
    value={snapMark(value,5,0.5)} disabled={config.disabled}
    onChange={e=>onChange(snapMark(e.currentTarget.valueAsNumber,5,0.5))}/></label>
}
