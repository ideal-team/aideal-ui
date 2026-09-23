import {useId} from 'react'
import {useControllableState} from './controlledState.js'
import {resolveSource,type SourceCard} from './Sources.js'
export type SourcesProps={
  cards:readonly SourceCard[]
  version:string
  ids:readonly string[]
  expanded?:boolean
  defaultExpanded?:boolean
  onExpand?:(open:boolean)=>void
}
export function Sources({cards,version,ids,expanded,defaultExpanded=false,onExpand}:SourcesProps){
  const [open,request]=useControllableState(expanded,defaultExpanded,onExpand)
  const listId=useId()
  const rows=[...new Set(ids)].map(id=>({id,source:resolveSource(cards,version,id)}))
  const count=rows.filter(item=>item.source).length
  return <section aria-label="引用来源">
    <button type="button" aria-expanded={open} aria-controls={listId}
      onClick={()=>request(!open)}>来源（匹配 {count} / {rows.length}）</button>
    <ol id={listId} hidden={!open}>
      {rows.map(({id,source})=><li key={id}>{source?
        <a href={source.href}>{source.title} · {version}</a>:
        <span>来源未核实（{id}）</span>}</li>)}
    </ol>
  </section>
}
