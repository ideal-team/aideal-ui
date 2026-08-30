import {createUploadQueue} from './uploadQueue.js'
export function createAttachmentDraft(chat:string,draft:string,
  send:(file:File,signal:AbortSignal)=>Promise<string>){
  const queue=createUploadQueue(2,send)
  const selected=new Set<string>()
  let seq=0
  function add(file:File){
    const id=JSON.stringify([chat,draft,++seq])
    selected.add(id)
    queue.add(id,file)
    return id
  }
  function take(id:string,text:string){
    const attachments:{id:string,url:string}[]=[]
    for(const key of selected){
      const current=queue.read(key)
      if(current?.state!=='done'||!current.url) return undefined
      attachments.push({id:key,url:current.url})
    }
    selected.clear()
    queue.clear()
    return {chat,id,text,attachments}
  }
  return {add,take,subscribe:queue.subscribe,read:queue.read,retry:queue.retry,
    remove(id:string){selected.delete(id);queue.remove(id)},
    clear(){selected.clear();queue.clear()}}
}
