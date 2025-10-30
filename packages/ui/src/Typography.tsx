import type {ReactNode} from 'react'
import {useConfig} from './config.js'

type IconProps = {glyph:string} & ({decorative:true,label?:never}|{decorative?:false,label:string})
export function Icon(props:IconProps) {
  if (props.decorative) return <span aria-hidden="true">{props.glyph}</span>
  if (!props.label.trim()) throw new Error('独立图标需要名称')
  return <span role="img" aria-label={props.label}>{props.glyph}</span>
}
function TypographyRoot({as:Tag='p',children}:{as?:'p'|'h2'|'h3'|'span',children:ReactNode}) {
  return <Tag className="ad-text">{children}</Tag>
}
export function Link({href,children}:{href:string,children:string}) {
  return <a href={href}>{children}<Icon decorative glyph="↗"/></a>
}
export function RemovableTag({label,onRemove}:{label:string,onRemove:()=>void}) {
  const config = useConfig()
  const text = config.locale.startsWith('zh') ? '删除' : 'Remove '
  return <span>{label}<button type="button" disabled={config.disabled}
    aria-label={text+label} onClick={onRemove}><Icon decorative glyph="×"/></button></span>
}

type TextChildren = {children:ReactNode}
function Title({level=1,children}:TextChildren & {level?:1|2|3|4|5|6}) {
  const Heading = (['h1','h2','h3','h4','h5','h6'] as const)[level-1]
  return <Heading>{children}</Heading>
}
function Paragraph({rows,children}:TextChildren & {rows?:number}) {
  if (rows !== undefined && (!Number.isInteger(rows) || rows<1)) throw new RangeError('行数应为正整数')
  return <p style={rows ? {display:'-webkit-box',WebkitBoxOrient:'vertical',
    WebkitLineClamp:rows,overflow:'hidden'} : undefined}>{children}</p>
}
function Text({strong,code,mark,children}:TextChildren & {strong?:boolean,code?:boolean,mark?:boolean}) {
  let body = children
  if (code) body = <code>{body}</code>
  if (mark) body = <mark>{body}</mark>
  if (strong) body = <strong>{body}</strong>
  return <span>{body}</span>
}
export const Typography = Object.assign(TypographyRoot,{Title,Paragraph,Text,Link})
