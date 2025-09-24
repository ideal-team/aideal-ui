import {useEffect,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {LayerPortal} from './LayerPortal.js'
export function Portal({anchor,container,disabled=false,children}:{
  anchor?:HTMLElement|null;container?:HTMLElement|null;disabled?:boolean;children:ReactNode
}){
  const [mounted,ready]=useState(false)
  useEffect(()=>ready(true),[])
  if(disabled)return <>{children}</>
  if(!mounted || container===null || anchor===null)return null
  if(anchor)return <LayerPortal anchor={anchor} container={container}>{children}</LayerPortal>
  return createPortal(children,container??document.body)
}
