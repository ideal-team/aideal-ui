import {useEffect,useRef,type ReactNode} from 'react'
import {observeWidth} from './observeWidth.js'
import {useStableEvent} from './stableEvent.js'
export function ResizeObserver({children,onWidth}:{
  children:ReactNode;onWidth:(value:number)=>void
}){
  const node=useRef<HTMLDivElement>(null)
  const report=useStableEvent(onWidth)
  useEffect(()=>{
    if(node.current)return observeWidth(node.current,report)
  },[report])
  return <div ref={node}>{children}</div>
}
