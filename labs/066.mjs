import assert from 'node:assert/strict'
import { indexOrg } from '@aideal/ui'
const nodes = [{ id: 'east', label: '华东', children: [
  { id: 'sh', label: '上海' }, { id: 'hz', label: '杭州' },
] }]
const selected = new Set(['sh'])
const closed = indexOrg(nodes, new Set(), selected)
const open = indexOrg(nodes, new Set(['east']), selected)
assert.deepEqual(closed.visible.map(x => x.node.id), ['east'])
assert.deepEqual(open.visible.map(x => x.node.id), ['east', 'sh', 'hz'])
assert.equal(open.all.get('hz').parent, 'east')
assert.deepEqual(closed.totals.get('east'), { leaves: 2, checked: 1, mixed: true })
assert.throws(() => indexOrg([...nodes, ...nodes], new Set(), selected), /重复节点/)

await import('./066-extra.mjs')
