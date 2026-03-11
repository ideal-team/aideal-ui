import type { OrgNode } from './treeIndex.js'
import { Select } from './Select.js'
import type { StoreOption } from './Select.js'

export function changeLevel(path: readonly string[], index: number, id: string) {
  return [...path.slice(0, index), ...(id ? [id] : [])]
}

export type CascaderProps = {
  label: string; options: readonly OrgNode[]; value: string[]; onChange: (path: string[]) => void
}

export function Cascader({ label, options, value, onChange }: CascaderProps) {
  const levels = []
  let current = options
  while (current.length) {
    const i = levels.length
    const selected = current.find(o => o.id === value[i])
    levels.push(<Select key={i} label={label + ' 第' + (i + 1) + '级'}
      value={selected?.id ?? ''} onChange={id => onChange(changeLevel(value, i, id))}
      options={[{ value: '', label: '请选择' }, ...current.map(o => ({ value: o.id, label: o.label }))]} />)
    current = selected?.children ?? []
  }
  return <>{levels}</>
}

export function storeLeaves(nodes: readonly OrgNode[], prefix = ''): StoreOption[] {
  return nodes.flatMap(node => {
    const label = prefix + node.label
    return node.children?.length ? storeLeaves(node.children, label + ' / ') : [{ value: node.id, label }]
  })
}

export function TreeSelect(props: {
  label: string; options: readonly OrgNode[]; value: string; onChange: (value: string) => void
}) {
  return <Select {...props} options={storeLeaves(props.options)} />
}

export function Transfer({ options, value, onChange, label }: {
  options: readonly StoreOption[]; value: string[]; onChange: (ids: string[]) => void; label: string
}) {
  const chosen = new Set(value)
  return <fieldset><legend>{label}</legend>{[false, true].map(right =>
    <section key={String(right)} aria-label={right ? '已选' : '可选'}>
      {options.filter(o => chosen.has(o.value) === right).map(o =>
        <button type="button" key={o.value} onClick={() =>
          onChange(right ? value.filter(id => id !== o.value) : [...value, o.value])}>
          {right ? '移出' : '移入'} {o.label}
        </button>)}
    </section>)}</fieldset>
}
