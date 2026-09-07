import {beginReply,reduceReply,type Reply,type ReplyEvent} from './reply.js'
type Conversation=Readonly<{
  chat:string
  draft:string
  top:number
  history:readonly Reply[]
  reply?:Reply
}>
export function createConversations(first:string){
  const all=new Map<string,Conversation>()
  const listeners=new Set<()=>void>()
  let active=first
  function get(chat:string){
    if(!all.has(chat)) all.set(chat,{chat,draft:'',top:0,history:[]})
    return all.get(chat)!
  }
  const notify=()=>listeners.forEach(fn=>fn())
  function set(chat:string,change:Partial<Conversation>){
    all.set(chat,{...get(chat),...change})
    if(chat===active)notify()
  }
  return {
    current:()=>get(active),
    subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}},
    select(chat:string){active=chat;notify()},
    edit(chat:string,draft:string){set(chat,{draft})},
    scroll(chat:string,top:number){set(chat,{top})},
    begin(chat:string,id:string){
      const {history,reply}=get(chat)
      if(reply?.state==='streaming')throw Error('请先结束当前回答')
      if(reply?.id===id||history.some(x=>x.id===id))throw Error('请求编号重复')
      set(chat,{history:reply?[...history,reply]:history,reply:beginReply(chat,id)})
    },
    receive(e:ReplyEvent){
      const reply=all.get(e.chat)?.reply
      if(!reply)return
      const next=reduceReply(reply,e)
      if(next!==reply)set(e.chat,{reply:next})
    }
  }
}
