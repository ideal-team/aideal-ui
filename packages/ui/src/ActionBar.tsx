import {useId,useRef,useState} from 'react'
import {useConfig} from './config.js'

export function moveIndex(disabled:readonly boolean[], from:number, step:1|-1) {
  const n = disabled.length
  for (let i = 1; i <= n; i++) {
    const next = ((from+i*step)%n+n)%n
    if (!disabled[next]) return next
  }
  return -1
}

export type ToolAction = {id:string,label:string,disabled?:boolean,run:()=>void}
export function ActionBar({label,items}:{label:string,items:readonly ToolAction[]}) {
  const titleId = useId()
  const config = useConfig()
  const [selected,setSelected] = useState<string>()
  const refs = useRef<(HTMLButtonElement|null)[]>([])
  const blocked = items.map(item=>config.disabled || !!item.disabled)
  const current = items.findIndex((item,i)=>item.id === selected && !blocked[i])
  const active = current < 0 ? moveIndex(blocked,-1,1) : current
  const forward = config.dir === 'rtl' ? -1 : 1
  return <div role="toolbar" aria-labelledby={titleId} dir={config.dir}>
    <span id={titleId}>{label}</span>
    {items.map((item,i)=><button type="button" key={item.id} ref={el=>{refs.current[i]=el}}
      disabled={blocked[i]} tabIndex={i===active?0:-1}
      onFocus={()=>setSelected(item.id)} onClick={item.run}
      onKeyDown={e=>{
        let next:number
        switch (e.key) {
          case 'ArrowRight': next = moveIndex(blocked,i,forward); break
          case 'ArrowLeft': next = moveIndex(blocked,i,forward===1?-1:1); break
          case 'Home': next = moveIndex(blocked,-1,1); break
          case 'End': next = moveIndex(blocked,blocked.length,-1); break
          default: return
        }
        e.preventDefault()
        refs.current[next]?.focus()
      }}>{item.label}</button>)}
  </div>
}
