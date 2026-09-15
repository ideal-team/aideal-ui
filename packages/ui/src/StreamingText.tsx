import {useLayoutEffect,useRef,useState} from 'react'
export function nearBottom(height:number,view:number,top:number){
  return height-view-top<=8
}
export function frameText(commit:(chunk:string)=>void,
  schedule:(cb:()=>void)=>number=requestAnimationFrame,
  unschedule:(id:number)=>void=cancelAnimationFrame){
  let items:string[]=[],ticket:number|undefined,epoch=0
  function reset(){
    ++epoch
    if(ticket!==undefined)unschedule(ticket)
    ticket=undefined
    items=[]
  }
  function flush(){
    const chunk=items.join('')
    reset()
    if(chunk)commit(chunk)
  }
  return {flush,cancel:reset,push(text:string){
    items.push(text)
    if(ticket!==undefined)return
    const mine=epoch
    ticket=schedule(()=>{if(mine===epoch)flush()})
  }}
}
export function StreamingText({text}:{text:string}){
  const area=useRef<HTMLDivElement>(null)
  const [following,set]=useState(true)
  useLayoutEffect(()=>{
    const node=area.current
    if(node&&following)node.scrollTop=node.scrollHeight
  },[text,following])
  return <div>
    <div role="region" aria-label="回答内容" tabIndex={0} ref={area}
      style={{maxHeight:'16rem',overflowY:'auto',whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}
      onScroll={e=>{
        const el=e.currentTarget
        set(nearBottom(el.scrollHeight,el.clientHeight,el.scrollTop))
      }}>{text}</div>
    {!following&&<button type="button" onClick={()=>{area.current?.focus();set(true)}}>回到最新</button>}
  </div>
}
