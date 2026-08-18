export type Reply = Readonly<{
  chat:string
  id:string
  seq:number
  state:'streaming'|'done'|'stop'|'error'
  text:string
  error?:string
}>
export type ReplyEvent = {
  chat:string
  id:string
  seq:number
  kind:'delta'|'done'|'stop'|'error'
  text?:string
}
export function beginReply(chat:string,id:string):Reply {
  return {chat,id,seq:0,state:'streaming',text:''}
}
export function reduceReply(reply:Reply,event:ReplyEvent):Reply {
  if(reply.chat!==event.chat || reply.id!==event.id || reply.state!=='streaming' ||
    event.seq!==reply.seq+1) return reply
  const next={...reply,seq:event.seq}
  switch(event.kind){
    case 'delta': return {...next,text:reply.text+(event.text??'')}
    case 'error': return {...next,state:'error',error:event.text??'回答中断'}
    case 'done': case 'stop': return {...next,state:event.kind}
    default:return reply
  }
}
