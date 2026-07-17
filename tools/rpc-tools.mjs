import {manifest} from './reader.mjs'
export const version=manifest.version
export function define(name,description,keys,run){
  const required=['version',...keys]
  const properties=Object.fromEntries(required.map(k=>[k,{type:'string',minLength:1,maxLength:120}]))
  return {spec:{name,description,
    inputSchema:{type:'object',properties,required,additionalProperties:false},
    annotations:{readOnlyHint:true,openWorldHint:false}},run}
}
export const info=define('about','核对组件库版本和声明入口',[],()=>({
  name:manifest.name,entry:manifest.types
}))
export function call(tools,name,args){
  const tool=tools.find(t=>t.spec.name===name)
  if(!tool) throw Error('未知工具')
  const keys=tool.spec.inputSchema.required
  if(!args||Array.isArray(args)||typeof args!=='object'||Object.keys(args).length!==keys.length||
    !keys.every(k=>Object.hasOwn(args,k)&&typeof args[k]==='string'&&args[k].trim()&&args[k].length<=120))
    throw Error('参数应为 '+keys.join(', '))
  const data=args.version===version ? tool.run(args) :
    {error:'未安装该版本，请加载匹配的资料或核对应用锁文件',supported:[version]}
  return {isError:!!data.error,content:[{type:'text',text:JSON.stringify({version,...data})}]}
}
