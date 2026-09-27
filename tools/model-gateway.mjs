import {createSSEData} from '@aideal/ui'
export async function* replay(events){
  const bytes=new TextEncoder().encode(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''))
  for(let i=0;i<bytes.length;i+=7) yield bytes.slice(i,i+7)
}
export async function* gateway({url,token,question,signal,request=fetch}){
  if(!token||new URL(url).protocol!=='https:') throw Error('缺少网关配置')
  const response=await request(url,{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'text/event-stream'},
    body:JSON.stringify({question}),signal:AbortSignal.any([signal,AbortSignal.timeout(30000)]),
    redirect:'error'
  })
  if(!response.ok||!response.body||!/^text\/event-stream\b/i.test(response.headers.get('content-type')??''))
    throw Error('网关响应不符合约定 '+response.status)
  for await(const chunk of response.body) yield chunk
}
export async function consume(bytes,task){
  const stream=createSSEData()
  try{
    for await(const part of bytes){
      if(task.signal.aborted)return
      for(const raw of stream.push(part)){
        const {kind,text}=JSON.parse(raw)
        if(kind==='done'||kind==='error'){
          task.emit(kind,kind==='error'?'上游中断':undefined)
          return
        }
        if(kind!=='delta'||typeof text!=='string')throw Error('非法片段')
        if(!task.emit(kind,text))return
      }
    }
    stream.finish()
    if(!task.signal.aborted)task.emit('error','未收到结束事件')
  }catch{
    if(!task.signal.aborted)task.emit('error','响应中断')
  }
}
