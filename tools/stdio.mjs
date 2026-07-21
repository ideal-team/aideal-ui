import {createInterface} from 'node:readline'
import {call} from './rpc-tools.mjs'
export function session(tools){
  let stage='new'
  return message=>{
    const {id,method,params={}}=message??{}
    const ok=result=>({jsonrpc:'2.0',id,result})
    const error=(code,message)=>({jsonrpc:'2.0',id:id??null,error:{code,message}})
    if(message?.jsonrpc!=='2.0'||typeof method!=='string')return error(-32600,'请求格式错误')
    if(id===undefined){
      if(method==='notifications/initialized'&&stage==='init')stage='ready'
      return
    }
    if(method==='ping')return ok({})
    if(method==='initialize'&&stage==='new'){
      stage='init'
      return ok({protocolVersion:'2025-06-18',capabilities:{tools:{}},
        serverInfo:{name:'aideal-course',version:'1.0.0'}})
    }
    if(stage!=='ready')return error(-32600,'请先完成握手')
    if(method==='tools/list')return ok({tools:tools.map(x=>x.spec)})
    if(method!=='tools/call')return error(-32601,'未知方法')
    try{return ok(call(tools,params.name,params.arguments))}
    catch(e){return error(-32602,e.message)}
  }
}
export async function serve(tools){
  const handle=session(tools)
  for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
    let reply
    try{reply=handle(JSON.parse(line))}
    catch{reply={jsonrpc:'2.0',id:null,error:{code:-32700,message:'无法解析'}}}
    if(reply)process.stdout.write(JSON.stringify(reply)+'\n')
  }
}
