import {Row,Col} from './LayoutParts.js'
import type {ReactNode} from 'react'
type RowProps = {children:ReactNode,gap?:number}
function spaceValue(gap?:number) {
  if (gap === undefined) return 'var(--ad-space, 8px)'
  if (!Number.isFinite(gap) || gap < 0) throw new RangeError('间距不能为负数或无穷大')
  return gap
}
export function Flex({children,gap,justify='start'}:RowProps & {justify?:'start'|'end'|'space-between'}) {
  return <div className="ad-flex" style={{display:'flex',alignItems:'center',flexWrap:'wrap',
    gap:spaceValue(gap),justifyContent:justify,minInlineSize:0}}>{children}</div>
}
export function Space(props:RowProps) {return <Flex {...props}/>}

function AutoGrid({children,gap,min=200}:RowProps & {min?:number}) {
  if (!Number.isFinite(min) || min <= 0) throw new RangeError('列宽应为正数')
  const columns = 'repeat(auto-fit, minmax(min(100%, '+min+'px), 1fr))'
  return <div className="ad-grid" style={{display:'grid',gap:spaceValue(gap),gridTemplateColumns:columns}}>
    {children}
  </div>
}

export const Grid = Object.assign(AutoGrid,{Row,Col})
