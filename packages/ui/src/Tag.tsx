import type {MouseEventHandler,ReactNode} from 'react'
import {useConfig} from './config.js'

type RemoveAction = MouseEventHandler<HTMLButtonElement>
export type TagProps = {
  color?:'primary'|'danger'|'default'
  icon?:ReactNode
} & (
  | {children:ReactNode,onClose?:never,closeLabel?:never}
  | {children:string,onClose:RemoveAction,closeLabel?:string}
  | {children:ReactNode,onClose:RemoveAction,closeLabel:string}
)

export function Tag({color='default',icon,children,onClose,closeLabel}:TagProps) {
  const {locale,disabled} = useConfig()
  const name = typeof children === 'string' ? children.trim() : ''
  const label = closeLabel?.trim() || (name && (locale.startsWith('zh')?'移除':'Remove ')+name)
  if (onClose && !label) throw new Error('请给移除按钮提供 closeLabel')
  return <span className="ad-tag" data-color={color} style={{display:'inline-flex',gap:4,
    alignItems:'center',border:'1px solid currentColor',paddingInline:6,borderRadius:4}}>
    {icon}{children}
    {onClose && <button type="button" disabled={disabled} onClick={onClose} aria-label={label}>
      <span aria-hidden="true">×</span>
    </button>}
  </span>
}

export type DividerProps =
  | {orientation?:'horizontal'|'vertical',decorative?:boolean,children?:never}
  | {orientation?:'horizontal',decorative?:false,children:string}
export function Divider({orientation='horizontal',decorative=false,children}:DividerProps) {
  const line = {borderBlockStart:'1px solid currentColor',flex:1}
  if (children !== undefined) return <div style={{display:'flex',alignItems:'center',gap:8}}>
    <span aria-hidden="true" style={line}/>{children}<span aria-hidden="true" style={line}/>
  </div>
  const vertical = orientation==='vertical'
  return <span role={decorative?undefined:'separator'} aria-hidden={decorative || undefined}
    aria-orientation={decorative?undefined:orientation}
    style={vertical ? {display:'inline-block',blockSize:'1em',borderInlineStart:'1px solid currentColor'} :
      {display:'block',borderBlockStart:'1px solid currentColor'}}/>
}
