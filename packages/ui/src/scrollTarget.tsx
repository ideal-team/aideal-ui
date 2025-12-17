import type {ReactNode} from 'react'
export function anchorOffset(scroll:number,containerTop:number,border:number,targetTop:number,inset:number,maximum:number) {
  return Math.max(0,Math.min(maximum,scroll+targetTop-containerTop-border-inset))
}
type JumpProps = {root:HTMLElement|null,target:HTMLElement|null,inset?:number,children:string}
export function jumpToHeading({root,target,inset=0}:Omit<JumpProps,'children'>) {
  if (!root || !target || !root.contains(target)) return false
  const top = anchorOffset(root.scrollTop,root.getBoundingClientRect().top,root.clientTop,
    target.getBoundingClientRect().top,inset,root.scrollHeight-root.clientHeight)
  root.scrollTo({top,behavior:'instant'})
  target.focus({preventScroll:true})
  return true
}
export function Anchor({id,children,...jump}:JumpProps & {id:string}) {
  return <a href={'#'+encodeURIComponent(id)} onClick={e=>{
    if (e.button!==0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return
    if (jumpToHeading(jump)) e.preventDefault()
  }}>{children}</a>
}
export function Affix({children,top=0}:{children:ReactNode,top?:number}) {
  return <div style={{position:'sticky',top,zIndex:1,background:'Canvas'}}>{children}</div>
}
export function BackTop({children,root,target}:Omit<JumpProps,'inset'>) {
  return <button type="button" onClick={()=>{
    if (root && target && root.contains(target)) {
      root.scrollTo({top:0,behavior:'instant'})
      target.focus({preventScroll:true})
    }
  }}>{children}</button>
}
