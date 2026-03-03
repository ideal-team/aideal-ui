import { OrgTreeView } from './Tree.js'
import type { TreeProps } from './Tree.js'
import { revealRow } from './VirtualTree.js'

export type VirtualTreeProps = TreeProps & { height: number; itemHeight?: number; overscan?: number }

export function VirtualTree({ height, itemHeight = 32, overscan = 2, ...props }: VirtualTreeProps) {
  if (height < itemHeight) throw RangeError('视口至少容纳一行')
  return <OrgTreeView {...props} viewport={{ height, itemHeight, overscan, reveal: revealRow }} />
}
