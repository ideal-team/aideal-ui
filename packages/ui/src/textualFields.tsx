import {useLayoutEffect,useRef,useState} from 'react'
import {Input} from './Input.js'
import {useConfig} from './config.js'

export function otpDraft(raw:string) {
  const text = raw.replace(/[ -]/g,'')
  return /^[0-9]{0,6}$/.test(text) ? text : undefined
}
export function fullColor(raw:string) {
  return /^#[0-9a-f]{6}$/i.test(raw) ? raw.toUpperCase() : undefined
}
export function fillMention(text:string,caret:number,name:string) {
  if (!Number.isInteger(caret) || caret < 0 || caret > text.length || !name || /[\s@]/.test(name)) return
  const before = text.slice(0,caret)
  if (!/(?:^|\s)@[^\s@]*$/.test(before)) return
  const prefix = before.slice(0,before.lastIndexOf('@')+1)+name
  return {text:prefix+text.slice(caret),caret:prefix.length}
}
export function InputOTP({label,value,onChange}:{label:string,value:string,onChange:(s:string)=>void}) {
  return <label>{label}<Input inputMode="numeric" autoComplete="one-time-code"
    value={value} onChange={raw=>{const code=otpDraft(raw); if (code !== undefined) onChange(code)}}/></label>
}
export function ColorField({initial,onApply}:{initial:string,onApply:(s:string)=>void}) {
  const [draft,setDraft] = useState(initial)
  const color = fullColor(draft)
  const config = useConfig()
  return <div><Input aria-label="色号" value={draft} onChange={setDraft}/>
    <button type="button" disabled={!color || config.disabled} onClick={()=>{if (color) onApply(color)}}>应用</button>
  </div>
}
export function Mentions({name}:{name:string}) {
  const [text,write] = useState('')
  const field = useRef<HTMLInputElement>(null), caret = useRef<number|null>(null)
  const config = useConfig()
  useLayoutEffect(()=>{
    if (field.current && caret.current !== null) {
      field.current.focus()
      field.current.setSelectionRange(caret.current,caret.current)
      caret.current = null
    }
  })
  return <div><Input aria-label="备注" ref={field} value={text} onChange={write}/>
    <button type="button" disabled={config.disabled} onClick={()=>{
      const el = field.current
      if (!el || el.selectionStart === null || el.selectionStart !== el.selectionEnd) return
      const next = fillMention(text,el.selectionStart,name)
      if (next && next.text !== text) { caret.current = next.caret; write(next.text) }
    }}>提及 {name}</button></div>
}
