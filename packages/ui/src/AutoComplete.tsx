import {useId} from 'react'
import {Input} from './Input.js'
import {NativeSelect,type NativeSelectProps} from './NativeSelect.js'

export function chooseEntry(allowFreeText:boolean) {
  return allowFreeText ? 'AutoComplete' : 'NativeSelect'
}
export type AutoCompleteProps = {
  label:string,value:string,onChange:(text:string)=>void,options:readonly string[],
  disabled?:boolean,name?:string
}
export function AutoComplete({label,value,onChange,options,disabled,name}:AutoCompleteProps) {
  const id = useId()
  return <div><label>{label}<Input name={name} list={id} value={value} disabled={disabled}
    onChange={onChange}/></label>
    <datalist id={id}>{[...new Set(options)].map(text=><option key={text} value={text}/>)}</datalist>
  </div>
}
export function StoreFields({options,value,onChange,note,onNote}:Pick<NativeSelectProps,'options'|'value'|'onChange'> &
  {note:string,onNote:(s:string)=>void}) {
  return <div>
    <AutoComplete label="配送备注" options={options.map(o=>o.label)} value={note} onChange={onNote}/>
    <NativeSelect required label="归属门店" options={options} value={value} onChange={onChange}/>
  </div>
}
