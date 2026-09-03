import {useId,useRef,useState} from 'react'
import {TextArea} from './Input.js'
import {shouldSend,submitDraft,type SenderProps} from './Sender.js'
export function suggestionAction(key:string,open:boolean,composing:boolean,shift=false){
  if(composing || shift)return 'edit'
  if(open && key==='Escape')return 'close'
  if(open && ['ArrowDown','ArrowUp'].includes(key))return 'move'
  if(key==='Enter')return open?'choose':'send'
  return 'edit'
}
export function Prompts({items,pick}:{items:readonly string[],pick:(item:string)=>void}){
  return <div role="group" aria-label="快捷提示">{items.map(item=>
    <button type="button" key={item} onClick={()=>pick(item)}>{item}</button>)}</div>
}
export function Suggestion({items,...p}:SenderProps&{items:readonly string[]}){
  const id=useId(),field=useRef<HTMLTextAreaElement>(null),ime=useRef(false)
  const [visible,show]=useState(false),[index,set]=useState(0)
  const open=visible && !!items.length && !p.disabled
  const active=Math.min(index,items.length-1)
  function pick(i:number){p.onChange(items[i]);show(false);field.current?.focus()}
  return <div>
    <TextArea ref={field} aria-label="消息，以斜杠打开命令" disabled={p.disabled}
      aria-autocomplete="list" aria-controls={open?id:undefined}
      aria-activedescendant={open?id+'-'+active:undefined}
      value={p.value} onChange={v=>{p.onChange(v);show(v.startsWith('/'));set(0)}}
      onCompositionStart={()=>{ime.current=true}} onCompositionEnd={()=>{ime.current=false}}
      onKeyDown={e=>{
        const composing=ime.current||e.nativeEvent.isComposing||e.nativeEvent.keyCode===229
        const action=suggestionAction(e.key,open,composing,e.shiftKey)
        if(action==='edit')return
        e.preventDefault()
        if(action==='close')return show(false)
        if(action==='move')return set((active+(e.key==='ArrowDown'?1:-1)+items.length)%items.length)
        if(!shouldSend(e.key,e.shiftKey,e.repeat,composing,false,0))return
        if(action==='choose')return pick(active)
        submitDraft(p)
      }}/>
    {open&&<div role="listbox" aria-label="可用命令" id={id}>{items.map((item,i)=>
      <div role="option" id={id+'-'+i} aria-selected={i===active} key={item}
        onMouseDown={e=>e.preventDefault()} onClick={()=>pick(i)}>
        {i===active?'› ':''}{item}
      </div>)}</div>}
    <button type="button" disabled={p.disabled} onClick={()=>{if(submitDraft(p))show(false)}}>发送</button>
  </div>
}
