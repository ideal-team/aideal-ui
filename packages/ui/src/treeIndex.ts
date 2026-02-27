export type OrgNode = { id: string; label: string; children?: readonly OrgNode[] }
export type OrgRow = {
  node: OrgNode; depth: number; parent?: string; position: number; siblings: number
}

export function indexOrg(
  roots: readonly OrgNode[], expanded: ReadonlySet<string>, selected: ReadonlySet<string>,
) {
  const visible: OrgRow[] = []
  const all = new Map<string, OrgRow>()
  const totals = new Map<string, { leaves: number; checked: number; mixed: boolean }>()
  function walk(items: readonly OrgNode[], shown: boolean, depth: number, parent?: string) {
    let leaves = 0, checked = 0
    for (const [i, node] of items.entries()) {
      if (all.has(node.id)) throw Error('重复节点 ' + node.id)
      const row = { node, depth, parent, position: i + 1, siblings: items.length }
      all.set(node.id, row)
      if (shown) visible.push(row)
      const stats = node.children?.length
        ? walk(node.children, shown && expanded.has(node.id), depth + 1, node.id)
        : { leaves: 1, checked: Number(selected.has(node.id)) }
      leaves += stats.leaves
      checked += stats.checked
      totals.set(node.id, { ...stats, mixed: stats.checked > 0 && stats.checked < stats.leaves })
    }
    return { leaves, checked }
  }
  walk(roots, true, 1)
  return { visible, all, totals }
}
