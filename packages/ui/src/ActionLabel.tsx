import type {ReactNode} from 'react'
type Placement = 'start'|'end'
export type ActionLabelProps = {
  icon: ReactNode
  children: string
  /** @deprecated 请迁移到 iconPlacement。 */
  iconPosition?: Placement
  iconPlacement?: Placement
}
export function ActionLabel({icon,children,iconPosition,iconPlacement}:ActionLabelProps){
  const start = (iconPlacement ?? iconPosition ?? 'start') === 'start'
  const mark = <span aria-hidden="true">{icon}</span>
  return <span>{start && mark}{children}{!start && mark}</span>
}
