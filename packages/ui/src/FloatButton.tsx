import {useEffect,useState,type ReactNode,type MouseEventHandler} from 'react'
import {useConfig} from './config.js'

export type FloatButtonProps = {
  label:string,icon?:ReactNode,content?:string,disabled?:boolean,bottom?:number,
  shape?:'circle'|'square',onClick:MouseEventHandler<HTMLButtonElement>
}
function Floating({label,icon,content,disabled,bottom=20,shape='circle',onClick}:FloatButtonProps) {
  const config = useConfig()
  if (!label.trim()) throw new Error('悬浮按钮需要可访问名称')
  return <button type="button" disabled={disabled ?? config.disabled}
    aria-label={label} onClick={onClick} style={{position:'fixed',insetInlineEnd:20,
      insetBlockEnd:'calc('+bottom+'px + env(safe-area-inset-bottom, 0px))',
      minWidth:48,minHeight:48,borderRadius:shape==='circle'?999:6,zIndex:2}}>
    {icon!=null && <span aria-hidden="true">{icon}</span>}
    {content ?? (icon==null ? label : null)}
  </button>
}

export function shouldShowBackTop(top:number,threshold:number) {
  return top>0 && top>=Math.max(0,threshold)
}
export type FloatBackTopProps = {
  root:HTMLElement|null,target:HTMLElement|null,label:string,
  visibilityHeight?:number,bottom?:number
}
function FloatingBackTop({root,target,label,visibilityHeight=400,bottom}:FloatBackTopProps) {
  const [visible,setVisible] = useState(false)
  useEffect(()=>{
    if (!root) {setVisible(false);return}
    function update(){setVisible(shouldShowBackTop(root!.scrollTop,visibilityHeight))}
    update()
    root.addEventListener('scroll',update,{passive:true})
    return ()=>root.removeEventListener('scroll',update)
  },[root,visibilityHeight])
  if (!root || !target || !visible) return null
  return <Floating label={label} bottom={bottom} icon="↑" onClick={()=>{
    if (!root.contains(target)) return
    target.focus({preventScroll:true})
    root.scrollTo({top:0,behavior:'instant'})
  }}/>
}
export const FloatButton = Object.assign(Floating,{BackTop:FloatingBackTop})
