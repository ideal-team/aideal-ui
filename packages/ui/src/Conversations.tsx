import {useControllableState} from './controlledState.js'
import {useConfig} from './config.js'
export type ConversationItem={key:string,label:string,disabled?:boolean}
export type ConversationsProps={
  items:readonly ConversationItem[]
  activeKey?:string
  defaultActiveKey?:string
  onActiveChange?:(key:string)=>void
  disabled?:boolean
  label?:string
}
export function Conversations({items,activeKey,defaultActiveKey='',
  onActiveChange,disabled,label='历史会话'}:ConversationsProps){
  const config=useConfig()
  const [active,request]=useControllableState(activeKey,defaultActiveKey,onActiveChange)
  if(new Set(items.map(item=>item.key)).size!==items.length||items.some(x=>!x.key))
    throw Error('会话需要非空且唯一的 key')
  return <nav aria-label={label}>
    {!items.length?<p>暂无会话</p>:<ul>{items.map(item=>
      <li key={item.key}>
        <button type="button" disabled={item.disabled||(disabled??config.disabled)}
          aria-current={item.key===active?'true':undefined} onClick={()=>request(item.key)}>
          <bdi>{item.label}</bdi>
        </button>
      </li>)}</ul>}
    {active&&!items.some(item=>item.key===active)&&<p role="status">当前会话已不可用</p>}
  </nav>
}
