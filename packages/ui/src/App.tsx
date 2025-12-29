import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {Message,Notification,noticeCenter,type Notice} from './Notification.js'

export type AppNoticeOptions = {key?:string,duration?:number}
export type AppNotice = AppNoticeOptions & {message:string}
export type AppFeedback = {
  message:(text:string,options?:AppNoticeOptions)=>string
  notification:(notice:AppNotice)=>string
  destroy:(key?:string)=>void
}
type AppEntry = Notice & {dismissible:boolean}
export function createAppFeedback(publish:(items:AppEntry[])=>void,maxCount=5) {
  if (!Number.isSafeInteger(maxCount) || maxCount<1) throw new RangeError('通知容量必须是正整数')
  let serial = 0
  const visible = new Map<string,boolean>()
  const center = noticeCenter(list=>{
    const keys = new Set(list.map(item=>item.id))
    for (const id of visible.keys()) if (!keys.has(id)) visible.delete(id)
    publish(list.map(item=>({...item,dismissible:visible.get(item.id) ?? true})))
  })
  function send({message,key,duration=3}:AppNotice,detail:boolean) {
    if (!Number.isFinite(duration) || duration<0) throw new RangeError('通知时长应为非负秒数')
    let id = key
    if (id===undefined) {
      do {id = 'notice-'+(++serial)} while (visible.has(id))
    }
    if (!visible.has(id) && visible.size>=maxCount) {
      const oldest = visible.keys().next().value
      if (oldest!==undefined) center.close(oldest)
    }
    visible.set(id,detail || duration===0)
    center.show({id,text:message},duration*1000)
    return id
  }
  const api:AppFeedback = {
    message:(text,options)=>send({...options,message:text},false),
    notification:notice=>send(notice,true),
    destroy:key=>key===undefined?center.destroy():center.close(key)
  }
  return {api,center}
}
const AppContext = createContext<AppFeedback|null>(null)
export function useApp() {
  const api = useContext(AppContext)
  if (!api) throw new Error('useApp 需要上层的 App 提供通知管理器')
  return api
}
function AppHost({children,maxCount=5}:{children:ReactNode,maxCount?:number}) {
  const [entries,setEntries] = useState<AppEntry[]>([])
  const [host] = useState(()=>createAppFeedback(setEntries,maxCount))
  useEffect(()=>()=>host.center.destroy(),[host])
  return <AppContext.Provider value={host.api}>
    {children}
    <div className="ad-notices">
      {entries.map(item=>item.dismissible ?
        <Notification key={item.id} center={host.center} notice={item}/> :
        <Message key={item.id} text={item.text}/>)}
    </div>
  </AppContext.Provider>
}
export const App = Object.assign(AppHost,{useApp})
