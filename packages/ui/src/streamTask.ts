import {beginReply,reduceReply,type Reply,type ReplyEvent} from './reply.js'
export function replyGate(chat:string,report:(state:Reply)=>void){
  type Task={reply:Reply,controller:AbortController,cancel:()=>void}
  let active:Task|undefined
  function stop(){
    const prev=active
    if(!prev)return
    active=undefined
    prev.reply=reduceReply(prev.reply,{chat,id:prev.reply.id,seq:prev.reply.seq+1,kind:'stop'})
    try{prev.cancel()}finally{prev.controller.abort();report(prev.reply)}
  }
  function begin(id:string,cancel=()=>{}){
    stop()
    const job:Task={reply:beginReply(chat,id),controller:new AbortController(),cancel}
    active=job
    report(job.reply)
    function emit(kind:ReplyEvent['kind'],text?:string){
      if(active!==job)return false
      job.reply=reduceReply(job.reply,{chat,id,seq:job.reply.seq+1,kind,text})
      if(job.reply.state!=='streaming')active=undefined
      report(job.reply)
      return true
    }
    return {signal:job.controller.signal,emit}
  }
  return {begin,stop}
}
