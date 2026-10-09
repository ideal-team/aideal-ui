import {pageRows} from '@aideal/ui'
export const orders=Array.from({length:10000},(_,i)=>({
  id:i===0?'A17':i===5?'B04':'OD'+String(i+1).padStart(5,'0'),
  shop:['南站店','东湖店','华庭店','北岸店','花园店'][i%5],
  cents:i===0?12800:i===5?8200:(i*3721)%50000+500,
  index:i
}))
export function query(text:string,reverse:boolean,page:number){
  const q=text.trim().toLowerCase()
  return pageRows(orders,r=>(r.id+' '+r.shop).toLowerCase().includes(q),
    (a,b)=>reverse?b.index-a.index:a.index-b.index,page,5)
}
export function restore(search:string){
  const params=new URLSearchParams(search)
  const ids=new Set(params.getAll('pick'))
  return new Set(orders.filter(r=>ids.has(r.id)).map(r=>r.id))
}
export type Batch={ids:string[];cents:number;readonly:boolean}
export const money=(n:number)=>'¥'+(n/100).toFixed(2)
