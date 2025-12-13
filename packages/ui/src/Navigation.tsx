import {useState} from 'react'

export type RouteMark = {path:string,label:string}
export type StepMark = {id:string,label:string}
export function routeState(url:string,routes:readonly RouteMark[],steps:readonly StepMark[]) {
  const {pathname,searchParams} = new URL(url,'https://example.invalid')
  const crumbs = routes.filter(({path})=>path==='/' || pathname===path || pathname.startsWith(path+'/'))
    .sort((a,b)=>a.path.length-b.path.length)
  const step = steps.find(s=>s.id===searchParams.get('step')) ?? steps[0]
  return {crumbs,current:crumbs.at(-1)?.path,step:step?.id}
}
export function Menu({routes,current}:{routes:readonly RouteMark[],current?:string}) {
  const [open,setOpen] = useState(true)
  return <nav aria-label="工作台"><button type="button" aria-expanded={open}
    onClick={()=>setOpen(!open)}>导航</button>
    <ul hidden={!open}>{routes.map(r=><li key={r.path}>
      <a href={r.path} aria-current={current===r.path?'page':undefined}>{r.label}</a>
    </li>)}</ul></nav>
}
export function Breadcrumb({items}:{items:readonly RouteMark[]}) {
  return <nav aria-label="当前位置"><ol>{items.map((r,i)=><li key={r.path}>
    {i===items.length-1 ? <span aria-current="page">{r.label}</span> : <a href={r.path}>{r.label}</a>}
  </li>)}</ol></nav>
}
export function Steps({items,current}:{items:readonly StepMark[],current?:string}) {
  return <ol aria-label="办理步骤">{items.map(s=><li key={s.id}
    aria-current={s.id===current?'step':undefined}>{s.label}</li>)}</ol>
}
