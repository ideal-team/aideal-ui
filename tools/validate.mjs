import {define} from './rpc-tools.mjs'
import {sampleTools} from './sample-tools.mjs'
import {details} from './search-tools.mjs'
export function checkFields({name,fields}){
  const data=details(name)
  if(data.error)return data
  const keys=[...new Set(fields.split(',').map(x=>x.trim()))]
  if(keys.some(x=>!/^[$\w-]+$/.test(x))) return {error:'请只传字段名，用逗号分隔'}
  const choices=data.variants.map((row,index)=>{
    const unknown=keys.filter(k=>!Object.hasOwn(row,k))
    const missing=Object.keys(row).filter(k=>!row[k].optional&&!keys.includes(k))
    return {index,unknown,missing,distance:unknown.length+missing.length}
  })
  const distance=Math.min(...choices.map(x=>x.distance))
  const near=choices.filter(x=>x.distance===distance)
  const hint=name==='Modal'&&keys.includes('visible') ?
    '显隐使用 open，参考 modal-open。若已有 open，人工核对后保留一个。' : undefined
  return {scope:'仅字段名，仍需检查类型和行为',ok:distance===0,near,hint}
}
export const tools=[...sampleTools,define('validate','字段名预检，以逗号分隔',['name','fields'],checkFields)]
