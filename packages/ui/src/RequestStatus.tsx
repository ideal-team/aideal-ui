import {Button} from './Button.js'

export type RequestView =
  | {kind:'loading'}
  | {kind:'sending',sent:number,total?:number}
  | {kind:'confirming'}
  | {kind:'failed',message:string}
  | {kind:'ready',rows:readonly {id:string,text:string}[]}

export function Progress({sent,total}:{sent:number,total?:number}) {
  const percent = total !== undefined && total>0 && Number.isFinite(total) && Number.isFinite(sent)
    ? Math.max(0,Math.min(100,Math.floor(sent/total*100))) : undefined
  return <progress max={100} value={percent} aria-label="凭证传输"/>
}
export function Skeleton() {
  return <div role="status">正在查询凭证<span aria-hidden="true" className="ad-skeleton"> ▬▬▬</span></div>
}
export function Result({state,retry,refresh}:{state:RequestView,retry:()=>void,refresh:()=>void}) {
  switch (state.kind) {
    case 'loading': return <Skeleton/>
    case 'sending': return <div>传输中<Progress sent={state.sent} total={state.total}/></div>
    case 'confirming': return <p role="status">传输已结束，等待服务端确认</p>
    case 'failed': return <div><p role="alert">{state.message}</p><Button onClick={retry}>重试</Button></div>
    case 'ready': return state.rows.length
      ? <ul>{state.rows.map(row=><li key={row.id}>{row.text}</li>)}</ul>
      : <div><p role="status">暂无符合条件的凭证</p><Button onClick={refresh}>重新查询</Button></div>
  }
}
