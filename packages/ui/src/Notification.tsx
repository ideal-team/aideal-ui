import {scheduleDelay,type DelayJob} from './motion.js'

export type Notice = {id:string,text:string}
type ClockEntry = {item:Notice,left:number,start:number,pause:Set<string>,cancel?:()=>void,tick:number}
export function noticeCenter(publish:(list:Notice[])=>void,schedule:DelayJob=scheduleDelay,now=()=>Date.now()) {
  const entries = new Map<string,ClockEntry>()
  const emit = ()=>publish([...entries.values()].map(e=>e.item))
  function close(id:string) {
    const entry = entries.get(id)
    if (!entry) return
    entries.delete(id)
    entry.cancel?.()
    emit()
  }
  function arm(entry:ClockEntry) {
    if (entry.pause.size || entry.left === Infinity) return
    const tick = ++entry.tick
    entry.start = now()
    entry.cancel = schedule(()=>{
      if (entries.get(entry.item.id)===entry && entry.tick===tick) close(entry.item.id)
    },entry.left)
  }
  function show(item:Notice,ms=3000) {
    const old = entries.get(item.id)
    old?.cancel?.()
    const entry:ClockEntry = {item:{...item},left:ms>0?ms:Infinity,start:0,tick:0,pause:new Set(old?.pause)}
    entries.set(item.id,entry)
    arm(entry)
    emit()
  }
  function pause(id:string,reason:string,hold:boolean) {
    const entry = entries.get(id)
    if (!entry || entry.pause.has(reason)===hold) return
    if (hold) {
      if (!entry.pause.size) {
        entry.tick++
        entry.cancel?.()
        entry.left = Math.max(0,entry.left-(now()-entry.start))
      }
      entry.pause.add(reason)
    } else {
      entry.pause.delete(reason)
      arm(entry)
    }
  }
  function destroy() {
    for (const entry of entries.values()) entry.cancel?.()
    entries.clear()
    emit()
  }
  return {show,close,pause,destroy}
}
export function Message({text}:{text:string}) { return <p role="status">{text}</p> }
export function Notification({notice,center}:{notice:Notice,center:ReturnType<typeof noticeCenter>}) {
  return <aside onMouseEnter={()=>center.pause(notice.id,'hover',true)}
    onMouseLeave={()=>center.pause(notice.id,'hover',false)}
    onFocus={()=>center.pause(notice.id,'focus',true)}
    onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) center.pause(notice.id,'focus',false)}}>
    <Message text={notice.text}/>
    <button type="button" aria-label={'关闭通知 '+notice.text} onClick={()=>center.close(notice.id)}>×</button>
  </aside>
}
