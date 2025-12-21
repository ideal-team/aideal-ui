import {useState,type ReactNode} from 'react'
import {formatCents} from './InputNumber.js'

export function Descriptions({items}:{items:readonly {term:string,value:ReactNode}[]}) {
  return <dl>{items.map(item=><div key={item.term}><dt>{item.term}</dt>
    <dd>{item.value ?? '暂无'}</dd></div>)}</dl>
}
export function Badge({text}:{text:string}) {
  return <span className="ad-badge"><span aria-hidden="true">● </span>{text}</span>
}
export type TimelineEvent = {id:string,at:string,text:string}
export function orderTimeline(events:readonly TimelineEvent[]) {
  const rows = events.map(event=>{
    const stamp = Date.parse(event.at)
    if (!/(Z|[+-]\d{2}:\d{2})$/.test(event.at) || !Number.isFinite(stamp)) throw new Error('需要带时区的时间')
    return {...event,stamp}
  })
  return rows.sort((a,b)=>a.stamp-b.stamp)
}
export function Timeline({events}:{events:readonly TimelineEvent[]}) {
  return <ol>{orderTimeline(events).map(e=><li key={e.id}>
    <time dateTime={e.at}>{new Date(e.stamp).toISOString()}</time> {e.text}
  </li>)}</ol>
}
type Person = {id:string,name:string,src?:string}
function Portrait({name,src}:Person) {
  const [failed,setFailed] = useState(false)
  return src && !failed ? <img src={src} alt="" width={32} height={32} onError={()=>setFailed(true)}/> :
    <span aria-hidden="true">{Array.from(name)[0]}</span>
}
export function Avatar(person:Person) {
  return <span><Portrait key={JSON.stringify([person.id,person.src])} {...person}/>{person.name}</span>
}
export function RefundDetails({cents,status,person,events}:{
  cents:number|null,status:string,person:Person,events:readonly TimelineEvent[]
}) {
  return <section><h2>退款明细</h2>
    <Descriptions items={[
      {term:'退款金额',value:cents === null ? null : formatCents(cents)},
      {term:'状态',value:<Badge text={status}/>},
      {term:'经办人',value:<Avatar {...person}/>}
    ]}/>
    <Timeline events={events}/>
  </section>
}
