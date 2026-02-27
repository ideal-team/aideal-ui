import { useId, useMemo, useState } from 'react'
import { indexOrg } from './treeIndex.js'
import type { OrgNode } from './treeIndex.js'
import { rowWindow } from './rowWindow.js'

export type TreeProps = {
  treeData: readonly OrgNode[]
  label: string
  expandedKeys: readonly string[]
  onExpand: (keys: string[]) => void
  checkedKeys: readonly string[]
  onCheck: (keys: string[]) => void
}

export function checkBranch(node: OrgNode, checked: readonly string[]) {
  const next = new Set(checked)
  const ids: string[] = []
  function collect(n: OrgNode) {
    if (n.children?.length) n.children.forEach(collect)
    else ids.push(n.id)
  }
  collect(node)
  const clear = ids.every(id => next.has(id))
  for (const id of ids) { if (clear) next.delete(id); else next.add(id) }
  return [...next]
}

type TreeViewport = {
  height: number; itemHeight: number; overscan: number
  reveal: (index: number, size: number, top: number, height: number) => number
}

export function OrgTreeView({ treeData, label, expandedKeys, onExpand, checkedKeys, onCheck, viewport }:
  TreeProps & { viewport?: TreeViewport }) {
  const [active, setActive] = useState<string>()
  const [top, setTop] = useState(0)
  const prefix = useId()
  const expanded = useMemo(() => new Set(expandedKeys), [expandedKeys])
  const { visible, all, totals } = useMemo(() => indexOrg(treeData, expanded, new Set(checkedKeys)),
    [treeData, expanded, checkedKeys])
  const positions = useMemo(() => new Map(visible.map((r, i) => [r.node.id, i])), [visible])
  let key = active
  while (key !== undefined && !positions.has(key)) key = all.get(key)?.parent
  const pos = key === undefined ? 0 : positions.get(key)!
  const win = viewport ? rowWindow(visible.length, viewport.itemHeight, top, viewport.height, viewport.overscan)
    : { start: 0, end: visible.length, before: 0, after: 0 }
  function toggle(node: OrgNode) {
    if (!node.children?.length) return onCheck(checkBranch(node, checkedKeys))
    const next = new Set(expanded)
    if (next.has(node.id)) next.delete(node.id)
    else next.add(node.id)
    onExpand([...next])
  }
  return <div role="tree" aria-label={label} tabIndex={0} aria-multiselectable
    style={viewport && { height: viewport.height, overflowY: 'auto' }}
    aria-activedescendant={pos >= win.start && pos < win.end ? prefix + '-' + pos : undefined}
    onScroll={e => { if (viewport) setTop(e.currentTarget.scrollTop) }}
    onKeyDown={e => {
      if (!visible.length || e.nativeEvent.isComposing) return
      const { node, parent } = visible[pos]
      const open = expanded.has(node.id)
      let target = pos
      switch (e.key) {
        case 'Home': target = 0; break
        case 'End': target = visible.length - 1; break
        case 'ArrowDown': target++; break
        case 'ArrowUp': target--; break
        case 'ArrowRight':
          if (node.children?.length) { if (open) target++; else toggle(node) }
          break
        case 'ArrowLeft':
          if (open && node.children?.length) toggle(node)
          else if (parent !== undefined) target = positions.get(parent)!
          break
        case 'Enter': toggle(node); break
        case ' ': onCheck(checkBranch(node, checkedKeys)); break
        default: return
      }
      e.preventDefault()
      target = Math.max(0, Math.min(visible.length - 1, target))
      if (viewport) {
        const el = e.currentTarget
        el.scrollTop = viewport.reveal(target, viewport.itemHeight, el.scrollTop, viewport.height)
        setTop(el.scrollTop)
      } else {
        document.getElementById(prefix + '-' + target)?.scrollIntoView({ block: 'nearest' })
      }
      setActive(visible[target].node.id)
    }}>
    <div role="presentation" style={{ paddingTop: win.before, paddingBottom: win.after }}>
      {visible.slice(win.start, win.end).map(({ node, depth, siblings, position }, i) => {
        const { checked, mixed } = totals.get(node.id)!
        const group = !!node.children?.length
        const open = expanded.has(node.id)
        return <div key={node.id} id={prefix + '-' + (win.start + i)} role="treeitem"
          aria-level={depth} aria-posinset={position} aria-setsize={siblings}
          aria-expanded={group ? open : undefined} aria-checked={mixed ? 'mixed' : !!checked}
          style={{ height: viewport?.itemHeight, overflow: 'hidden', paddingInlineStart: (depth - 1) * 16,
            outline: win.start + i === pos ? '2px solid currentColor' : undefined, outlineOffset: -2 }}
          onClick={e => {
            e.currentTarget.closest<HTMLElement>('[role=tree]')?.focus({ preventScroll: true })
            setActive(node.id)
            if ((e.target as HTMLElement).closest('[data-check]')) onCheck(checkBranch(node, checkedKeys))
            else toggle(node)
          }}>
          <span aria-hidden="true">{group && (open ? '▾ ' : '▸ ')}</span>
          <span data-check="" aria-hidden="true">{mixed ? '◩ ' : checked ? '☑ ' : '☐ '}</span>
          {node.label}
        </div>
      })}
    </div>
  </div>
}

export function Tree(props: TreeProps) { return <OrgTreeView {...props} /> }
