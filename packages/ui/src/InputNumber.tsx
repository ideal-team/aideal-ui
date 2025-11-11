import {useId,useState} from 'react'
import {Input} from './Input.js'

export function parseCents(raw:string):number|null|undefined {
  if (raw === '') return null
  const match = /^(-?)([0-9]+)(?:\.([0-9]{1,2}))?$/.exec(raw)
  if (!match || match[2].length > 14) return undefined
  const digits = BigInt(match[2])*100n + BigInt((match[3] ?? '').padEnd(2,'0'))
  const amount = Number(match[1] ? -digits : digits)
  return Number.isSafeInteger(amount) ? amount : undefined
}
export function formatCents(value:number|null) {
  if (value === null) return ''
  if (!Number.isSafeInteger(value)) throw new RangeError('金额需要安全整数分')
  const n = BigInt(Math.abs(value))
  return (value<0?'-':'')+String(n/100n)+'.'+String(n%100n).padStart(2,'0')
}

type AmountProps = {label:string,value:number|null,onChange:(cents:number|null)=>void,disabled?:boolean}
export function InputNumber({label,value,onChange,disabled}:AmountProps) {
  const [draft,setDraft] = useState<string>()
  const [error,setError] = useState(false)
  const id = useId()
  const confirmed = formatCents(value)
  return <div><label>{label}<Input inputMode="decimal" disabled={disabled}
    value={draft ?? confirmed} aria-describedby={error?id:undefined}
    onFocus={()=>{setDraft(confirmed);setError(false)}} onChange={setDraft}
    onBlur={e=>{
      const amount = parseCents(e.currentTarget.value)
      setDraft(undefined)
      setError(amount === undefined)
      if (amount !== undefined && amount !== value) onChange(amount)
    }}/></label>
    {error && <span role="alert" id={id}>金额格式或范围有误，已恢复原值</span>}
  </div>
}
