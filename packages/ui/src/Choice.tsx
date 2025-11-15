import {RadioControl,changeChoice} from './ChoiceGroup.js'
import {useId,useLayoutEffect,useRef} from 'react'
import {useConfig} from './config.js'

export type Choice = {value:string,label:string,disabled?:boolean}
export function checkSummary(items:readonly Choice[], selected:readonly string[]) {
  const eligible = new Set(items.filter(x=>!x.disabled).map(x=>x.value))
  const checked = new Set(selected)
  const count = [...eligible].filter(id=>checked.has(id)).length
  const all = eligible.size > 0 && count === eligible.size
  return {all,mixed:count>0 && !all,empty:eligible.size===0,
    toggle() {
      const next = new Set(checked)
      for (const id of eligible) { if (all) next.delete(id); else next.add(id) }
      return [...next]
    }}
}

type CheckProps = {name?:string,value?:string,label:string,checked:boolean,mixed?:boolean,disabled?:boolean,onChange:(value:boolean)=>void}
function SingleCheckbox({name,value,label,checked,mixed=false,disabled,onChange}:CheckProps) {
  const config = useConfig()
  const node = useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{if (node.current) node.current.indeterminate = mixed})
  return <label><input type="checkbox" name={name} value={value} ref={node} checked={checked} disabled={disabled ?? config.disabled}
    aria-checked={mixed?'mixed':checked} onChange={e=>onChange(e.currentTarget.checked)}/>{label}</label>
}

type GroupProps = {label:string,name?:string,options:readonly Choice[],value:string,onChange:(value:string)=>void}
export function RadioGroup({label,name,options,value,onChange}:GroupProps) {
  const id = useId(), config = useConfig()
  return <fieldset disabled={config.disabled}><legend>{label}</legend>
    {options.map(o=><label key={o.value}><input type="radio" name={name ?? id} value={o.value}
      checked={o.value===value} disabled={o.disabled} onChange={()=>onChange(o.value)}/>{o.label}</label>)}
  </fieldset>
}
export const Radio = Object.assign(RadioControl,{Group:RadioGroup})

export type CheckboxGroupProps = {
  name?:string,label:string,options:readonly Choice[],value:readonly string[],
  onChange:(next:string[])=>void,disabled?:boolean,selectAllLabel?:string
}
export function CheckboxGroup({name,label,options,value,onChange,disabled,selectAllLabel}:CheckboxGroupProps) {
  const config = useConfig()
  const blocked = disabled ?? config.disabled
  const summary = checkSummary(options,value)
  const selected = new Set(value)
  if (new Set(options.map(item=>item.value)).size !== options.length) throw new Error('选项编号重复')
  return <fieldset disabled={blocked}><legend>{label}</legend>
    {selectAllLabel && <SingleCheckbox label={selectAllLabel} checked={summary.all}
      mixed={summary.mixed} disabled={blocked || summary.empty}
      onChange={()=>onChange(summary.toggle())}/>}
    {options.map(item=><SingleCheckbox key={item.value} label={item.label} name={name}
      value={item.value} checked={selected.has(item.value)} disabled={blocked || item.disabled===true}
      onChange={next=>onChange(changeChoice(value,item,next))}/>)}
  </fieldset>
}
export const Checkbox = Object.assign(SingleCheckbox,{Group:CheckboxGroup})
