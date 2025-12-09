import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {moveIndex} from './ActionBar.js'
import {RadioGroup} from './Choice.js'
import {useConfig} from './config.js'

export function survivingTab(before:readonly string[],after:readonly string[],id?:string) {
  if (id !== undefined && after.includes(id)) return id
  const i = id === undefined ? 0 : Math.max(0,before.indexOf(id))
  return after[Math.min(i,after.length-1)]
}
type TabItem = {id:string,label:string,content:ReactNode}
export function Tabs({label,items}:{label:string,items:readonly TabItem[]}) {
  const config = useConfig()
  const ids = items.map(item=>item.id)
  const previous = useRef(ids)
  const prefix = useId()
  const [active,setActive] = useState<string|undefined>(ids[0])
  const [cursor,setCursor] = useState<string|undefined>(ids[0])
  const current = survivingTab(previous.current,ids,active)
  const focus = survivingTab(previous.current,ids,cursor)
  const refs = useRef(new Map<string,HTMLButtonElement>())
  const empty = useRef<HTMLParagraphElement>(null)
  const owned = useRef(false)
  useLayoutEffect(()=>{
    previous.current = ids
    if (active !== current) setActive(current)
    if (cursor !== focus) {
      setCursor(focus)
      const el = focus === undefined ? empty.current : refs.current.get(focus)
      if (owned.current && el && el.ownerDocument.activeElement === el.ownerDocument.body) el.focus()
    }
  })
  if (!items.length) return <p ref={empty} tabIndex={-1}>暂无可用内容</p>
  const key = (id:string)=>prefix+'-'+encodeURIComponent(id)
  const controls = ids.map(()=>false)
  return <div dir={config.dir}>
    <div role="tablist" aria-label={label} onBlur={e=>{if(e.relatedTarget) owned.current=false}}>
      {items.map(({id,label},i)=><button key={id} type="button" role="tab" id={key(id)}
        ref={el=>{if(el) refs.current.set(id,el);else refs.current.delete(id)}}
        aria-controls={key(id)+'-panel'} aria-selected={id===current} tabIndex={id===focus?0:-1}
        onFocus={()=>{owned.current=true;setCursor(id)}} onClick={()=>{setActive(id);setCursor(id)}}
        onKeyDown={e=>{
          const step = config.dir==='rtl' ? -1 : 1
          const next = e.key==='Home'?0:e.key==='End'?ids.length-1:
            e.key==='ArrowRight'?moveIndex(controls,i,step):
            e.key==='ArrowLeft'?moveIndex(controls,i,step===1?-1:1):-1
          if(next>=0) {e.preventDefault();refs.current.get(ids[next])?.focus()}
        }}>{label}</button>)}
    </div>
    {items.map(item=><section key={item.id} role="tabpanel" tabIndex={0} id={key(item.id)+'-panel'}
      aria-labelledby={key(item.id)} hidden={item.id!==current}>{item.content}</section>)}
  </div>
}
export const Segmented = RadioGroup
