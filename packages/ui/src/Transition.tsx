import {useEffect,useState,type ReactNode} from 'react'
import {createMotion,type MotionStep} from './motion.js'
export function Transition({open,duration=180,children}:{
  open:boolean;duration?:number;children:ReactNode
}){
  const [step,setStep]=useState<MotionStep>(open?'open':'closed')
  const [motion]=useState(()=>createMotion(setStep))
  const [reduced,setReduced]=useState(true)
  useEffect(()=>{
    const query=window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync=()=>setReduced(query.matches)
    sync()
    query.addEventListener('change',sync)
    return ()=>query.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    motion.set(open,duration,reduced)
  },[motion,open,duration,reduced])
  useEffect(()=>()=>motion.dispose(),[motion])
  if(step==='closed')return null
  const leaving=step==='leaving'
  return <div data-step={step} inert={leaving} style={{
    opacity:leaving?0:1,transition:reduced?'none':'opacity '+Math.max(0,duration)+'ms'
  }}>{children}</div>
}
