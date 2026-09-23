const labels={pending:'等待中',running:'进行中',success:'已完成',error:'失败',cancelled:'已停止'}
export type ThoughtChainItem={
  key:string
  title:string
  status:keyof typeof labels
  detail?:string
}
export type ThoughtChainProps={items:readonly ThoughtChainItem[],label?:string}
export function ThoughtChain({items,label='任务进度'}:ThoughtChainProps){
  const count=(s:ThoughtChainItem['status'])=>items.filter(x=>x.status===s).length
  return <section aria-label={label}>
    <p role="status">共 {items.length} 步，已完成 {count('success')}，
      进行中 {count('running')}，失败 {count('error')}，已停止 {count('cancelled')}</p>
    <ol>{items.map(x=>{
      const title=x.title+' · '+labels[x.status]
      return <li key={x.key}>{x.detail?
        <details><summary>{title}</summary><p>{x.detail}</p></details>:title}</li>
    })}</ol>
  </section>
}
