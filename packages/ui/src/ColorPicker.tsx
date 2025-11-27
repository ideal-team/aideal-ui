import {useId,useState} from 'react'
import {useConfig} from './config.js'
import {useControllableState} from './controlledState.js'
import {fullColor} from './textualFields.js'

export type ColorPickerProps = {
  label:string,value?:string,defaultValue?:string,onChange?:(hex:string)=>void,
  presets?:readonly string[],showText?:boolean,disabled?:boolean,name?:string
}
export function normalizeSwatch(raw:string) {
  const hex = fullColor(raw)
  if (!hex) throw new RangeError('色号需要 #RRGGBB 格式')
  return hex
}
export function ColorPicker({label,value,defaultValue='#000000',onChange,presets=[],showText=false,
  disabled,name}:ColorPickerProps) {
  const config = useConfig(), errorId = useId()
  const [current,request] = useControllableState(value===undefined ? undefined : normalizeSwatch(value),
    normalizeSwatch(defaultValue),onChange)
  const [draft,edit] = useState<string>()
  const [invalid,report] = useState(false)
  const swatches = [...new Set(presets.map(normalizeSwatch))]
  function apply(raw:string) {
    const next = fullColor(raw)
    edit(undefined)
    report(!next)
    if (next) request(next)
  }
  return <fieldset disabled={disabled ?? config.disabled}>
    <legend>{label}</legend>
    <input type="color" name={name} aria-label={label} value={current.toLowerCase()}
      onChange={e=>apply(e.currentTarget.value)}/>
    {showText && <input type="text" aria-label={label+'色号'} value={draft ?? current}
      aria-describedby={invalid?errorId:undefined}
      onChange={e=>{report(false);edit(e.currentTarget.value)}}
      onKeyDown={e=>{
        if (e.nativeEvent.isComposing) return
        if (e.key==='Enter') {e.preventDefault();apply(e.currentTarget.value)}
        if (e.key==='Escape' && draft!==undefined) {e.preventDefault();edit(undefined);report(false)}
      }} onBlur={()=>{if (draft!==undefined) apply(draft)}}/>}
    {invalid && <span role="alert" id={errorId}>色号需要六位十六进制数字，已恢复原值</span>}
    {swatches.map(hex=><button type="button" key={hex} aria-label={'选择 '+hex}
      aria-pressed={hex===current} onClick={()=>apply(hex)}>
      <span aria-hidden="true" style={{backgroundColor:hex,display:'inline-block',width:24,height:24}}/>
    </button>)}
  </fieldset>
}
