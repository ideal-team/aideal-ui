import {useId,useState} from 'react'
import {Bubble} from './Bubble.js'
export type AssistantEntry={
  id?:string
  name:string
  version:string
  example:string
  diagnosis:string
  description?:string
  answer?:string
  verified?:boolean
}
export function findEntries(entries:readonly AssistantEntry[],query:string){
  const needle=query.trim().toLowerCase()
  return entries.filter(x=>(x.name+' '+(x.description??'')).toLowerCase().includes(needle))
}
const entryKey=(row:AssistantEntry)=>JSON.stringify([row.name,row.version,row.id??row.example])
function Evidence({row}:{row:AssistantEntry}){
  const [copy,setCopy]=useState('')
  async function copyExample(){
    try{await navigator.clipboard.writeText(row.example);setCopy('已复制示例')}
    catch{setCopy('剪贴板不可用，请手动选择代码')}
  }
  return <section aria-label="示例和诊断">
    <h3>{row.name} · {row.version}</h3>
    <Bubble parts={[
      {kind:'text',text:row.answer??row.description??'离线示例'},
      {kind:'code',text:row.example},
      {kind:row.verified?'text':'error',text:row.diagnosis}
    ]}/>
    {row.verified&&<button type="button" onClick={copyExample}>复制示例</button>}
    <span role="status">{copy}</span>
  </section>
}
export function AssistantPanel({entries}:{entries:readonly AssistantEntry[]}){
  const [q,change]=useState(''),[key,select]=useState('')
  const id=useId()
  const hits=findEntries(entries,q)
  const row=hits.find(x=>entryKey(x)===key)??hits[0]
  return <section aria-label="组件助手">
    <label htmlFor={id}>按组件名或用途查证</label>
    <input id={id} type="search" value={q} onChange={e=>{change(e.target.value);select('')}}/>
    <ul>{hits.map(item=><li key={entryKey(item)}>
      <button type="button" aria-pressed={row===item} onClick={()=>select(entryKey(item))}>
        {item.name} {item.id} · {item.version}
      </button>
    </li>)}</ul>
    {row?<Evidence key={entryKey(row)} row={row}/>:<p role="status">没有匹配资料，请补充用途或核对版本。</p>}
  </section>
}
