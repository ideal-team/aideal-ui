import {useConfig} from './config.js'

export type NativeValue = string|number
export type NativeOption = {label:string,value:NativeValue,disabled?:boolean}
export function optionKey(value:NativeValue|null) {
  if (value === null) return ''
  if (typeof value === 'string') return 's:'+value
  if (!Number.isSafeInteger(value) || Object.is(value,-0)) throw new RangeError('请使用唯一的安全整数或字符串编号')
  return 'n:'+value
}
export function indexOptions(options:readonly NativeOption[]) {
  const lookup = new Map<string,NativeOption>()
  for (const option of options) {
    const key = optionKey(option.value)
    if (lookup.has(key)) throw new Error('重复的编号 '+key)
    lookup.set(key,option)
  }
  return (key:string) => {
    if (!key) return null
    const option = lookup.get(key)
    return option && !option.disabled ? option.value : undefined
  }
}

export type NativeSelectProps = {
  label:string
  options:readonly NativeOption[]
  value:NativeValue|null
  onChange:(next:NativeValue|null)=>void
  disabled?:boolean
  name?:string
  required?:boolean
  placeholder?:string
}
export function NativeSelect({label,options,value,onChange,disabled,name,required,placeholder}:NativeSelectProps) {
  const config = useConfig()
  const decode = indexOptions(options)
  const current = options.some(o=>Object.is(o.value,value)) ? optionKey(value) : ''
  return <label>{label}<select name={name} value={current} required={required} disabled={disabled ?? config.disabled}
    onChange={e=>{
      const next = decode(e.currentTarget.value)
      if (next !== undefined) onChange(next)
    }}>
    <option value="">{placeholder ?? (config.locale.startsWith('zh')?'请选择':'Choose')}</option>
    {options.map(o=><option key={optionKey(o.value)} value={optionKey(o.value)} disabled={o.disabled}>{o.label}</option>)}
  </select></label>
}
