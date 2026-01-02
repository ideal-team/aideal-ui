import {useId,type ReactNode} from 'react'
export function Watermark({text,children}:{text:string;children:ReactNode}){
  const id='mark-'+useId().replace(/[^a-zA-Z0-9_-]/g,'_')
  return <div style={{position:'relative'}}>
    {children}
    <svg width="100%" height="100%" aria-hidden="true" focusable="false"
      style={{position:'absolute',inset:0,pointerEvents:'none',opacity:.16}}>
      <defs><pattern id={id} patternUnits="userSpaceOnUse" width="180" height="96">
        <text x="90" y="48" textAnchor="middle" fill="currentColor"
          transform="rotate(-24 90 48)">{text}</text>
      </pattern></defs>
      <rect width="100%" height="100%" fill={'url(#'+id+')'}/>
    </svg>
  </div>
}
