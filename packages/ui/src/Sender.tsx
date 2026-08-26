import {useRef} from 'react'
import {searchKey,TextArea} from './Input.js'
export type SenderProps={
  value:string
  onChange:(text:string)=>void
  onSend:(text:string)=>void|false
  disabled?:boolean
}
export function shouldSend(key:string,shift:boolean,repeat:boolean,local:boolean,native:boolean,code:number){
  return !shift && !repeat && searchKey(key,local,native,code)
}
export function submitDraft({value,onSend,onChange,disabled}:SenderProps){
  const text=value.trim()
  if(disabled || !text || onSend(text)===false) return false
  onChange('')
  return true
}
export function Sender(props:SenderProps){
  const composing=useRef(false)
  function send(){if(!composing.current) submitDraft(props)}
  return <div>
    <TextArea aria-label="消息内容" value={props.value} onChange={props.onChange}
      disabled={props.disabled}
      onCompositionStart={()=>{composing.current=true}}
      onCompositionEnd={()=>{composing.current=false}}
      onKeyDown={e=>{
        if(e.defaultPrevented || !shouldSend(e.key,e.shiftKey,e.repeat,
          composing.current,e.nativeEvent.isComposing,e.nativeEvent.keyCode)) return
        e.preventDefault()
        send()
      }}/>
    <button type="button" onClick={send} disabled={props.disabled||!props.value.trim()}>发送</button>
  </div>
}
