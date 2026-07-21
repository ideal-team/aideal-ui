import {define,info,version} from './rpc-tools.mjs'
import {entries,search} from './search.mjs'
import {choose} from './intent.mjs'
import {variantReader} from './variants.mjs'
let read
export function details(name){
  if(!entries.some(x=>x.name===name)) return {error:'尚未收录 '+name}
  read??=variantReader()
  return {name,variants:read(name)}
}
function limit(row){
  const entries=Object.entries(row)
  const priority=([key,v])=>!v.optional?0:['value','onChange','multiple','htmlType','disabled'].includes(key)?1:2
  entries.sort((a,b)=>priority(a)-priority(b))
  return {total:entries.length,fields:Object.fromEntries(entries.slice(0,16))}
}
export const searchTools=[
  info,
  define('catalog','列出有教学资料的条目',[],()=>({entries})),
  define('search','按名称、描述或需求检索',['query'],({query})=>{
    const hits=search(query,version)
    if(hits[0]?.via==='exact'||query.includes('.')||query==='MemoBox')return {hits}
    const intent=choose(query)
    return intent.name?{hits:search(intent.name,version)}:{hits,...intent}
  }),
  define('api','查规范名的属性分支，每支最多 16 项',['name'],({name})=>{
    const data=details(name)
    if(data.error)return data
    return {name,variants:data.variants.map(limit)}
  })
]
