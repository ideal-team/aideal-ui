export type SourceCard={id:string,version:string,title:string}
export function resolveSource(cards:readonly SourceCard[],version:string,id:string){
  const hits=cards.filter(x=>x.version===version&&x.id===id)
  if(hits.length!==1||!/^\d+\.\d+\.\d+$/.test(version)||!/^\w+(\.\w+)*$/.test(id))return
  return {title:hits[0].title,href:'/ai/'+version+'/'+id+'.json'}
}
export function SourceProgress({cards,version,ids,stage}:{
  cards:readonly SourceCard[]
  version:string
  ids:readonly string[]
  stage:'查询中'|'查证结束'|'查询中断'
}){
  const rows=[...new Set(ids)].map(id=>({id,source:resolveSource(cards,version,id)}))
  return <section aria-label="资料核对">
    <p role="status">{stage}，已匹配 {rows.filter(row=>row.source).length} 份资料</p>
    <ul>{rows.map(({id,source})=><li key={id}>
      {source?<a href={source.href}>{source.title}（{version}）</a>:<span>来源未核实（{id}）</span>}
    </li>)}</ul>
  </section>
}
