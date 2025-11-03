import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {observeWidth} from './observeWidth.js'

type Region = {children:ReactNode}
function LayoutRoot({hasSider=false,children}:Region & {hasSider?:boolean}) {
  return <div style={{display:'flex',minInlineSize:0,flexDirection:hasSider?'row':'column',
    flexWrap:hasSider?'wrap':'nowrap'}}>{children}</div>
}
function Header({children}:Region) {return <header>{children}</header>}
function Footer({children}:Region) {return <footer>{children}</footer>}
function Sider({children,label}:Region & {label?:string}) {
  return <aside aria-label={label} style={{flex:'0 1 15rem',minInlineSize:0}}>{children}</aside>
}
function Content({as:Element='main',children}:Region & {as?:'main'|'section'|'div'}) {
  return <Element style={{flex:'1 1 22rem',minInlineSize:0}}>{children}</Element>
}
export const Layout = Object.assign(LayoutRoot,{Header,Sider,Content,Footer})

export function Container({width=1200,children}:Region & {width?:number|string}) {
  if (typeof width==='number' && (!Number.isFinite(width) || width<=0)) throw new RangeError('容器宽度必须大于零')
  return <div style={{boxSizing:'border-box',inlineSize:'100%',maxInlineSize:width,marginInline:'auto',
    paddingInline:'var(--ad-space, 8px)',overflowWrap:'anywhere'}}>{children}</div>
}

const RowWidth = createContext(0)
export type GridRowProps = Region & {gutter?:number|readonly [number,number]}
export function Row({children,gutter=0}:GridRowProps) {
  const [x,y] = typeof gutter==='number'?[gutter,gutter]:gutter
  const root = useRef<HTMLDivElement>(null)
  const [width,setWidth] = useState(0)
  useEffect(()=>{if(root.current) return observeWidth(root.current,setWidth)},[])
  if (![x,y].every(v=>Number.isFinite(v) && v>=0)) throw new RangeError('行列间距须为非负数')
  return <div ref={root} style={{display:'grid',gridTemplateColumns:'repeat(24, minmax(0, 1fr))',
    columnGap:'min('+x+'px, 3%)',rowGap:y}}>
    <RowWidth.Provider value={width}>{children}</RowWidth.Provider>
  </div>
}
export type GridSpan = {span?:number,md?:number,lg?:number}
export function columnSpan({span=24,md=span,lg=md}:GridSpan,width:number) {
  for (const value of [span,md,lg]) {
    if (!Number.isInteger(value) || value<1 || value>24) throw new RangeError('列跨度应为 1 到 24 的整数')
  }
  return width>=1024 ? lg : width>=768 ? md : span
}
export function Col({children,...sizes}:Region & GridSpan) {
  const width = useContext(RowWidth)
  return <div style={{minInlineSize:0,overflowWrap:'anywhere',gridColumn:'span '+columnSpan(sizes,width)}}>
    {children}
  </div>
}
