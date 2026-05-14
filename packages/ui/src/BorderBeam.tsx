import {useEffect,useRef,type ReactNode} from 'react'
export function BorderBeam({children,duration=2400,color='currentColor'}:{
  children:ReactNode;duration?:number;color?:string
}){
  const path=useRef<SVGRectElement>(null)
  useEffect(()=>{
    const box=path.current
    if(!box||duration<=0||!box.animate)return
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    let animation:Animation|undefined
    function sync(){
      animation?.cancel()
      if(!media.matches)animation=box!.animate([
        {strokeDasharray:'12 88',strokeDashoffset:'0'},
        {strokeDasharray:'12 88',strokeDashoffset:'-100'}
      ],{duration,iterations:Infinity})
    }
    sync()
    media.addEventListener('change',sync)
    return ()=>{media.removeEventListener('change',sync);animation?.cancel()}
  },[duration])
  return <div style={{position:'relative',padding:12}}>
    {children}
    <svg width="100%" height="100%" aria-hidden="true" focusable="false"
      style={{position:'absolute',inset:0,pointerEvents:'none'}}>
      <rect ref={path} pathLength={100} width="100%" height="100%" rx="12"
        stroke={color} strokeWidth="4" fill="none"/>
    </svg>
  </div>
}
