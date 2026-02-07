import assert from 'node:assert/strict'
import { togglePage, pageCheckState } from '@aideal/ui'
const a = [{ id: 'A17' }, { id: 'A18', disabled: true }]
const b = [{ id: 'B04' }, { id: 'B05' }]
const first = togglePage(new Set(), a, true)
assert.equal(pageCheckState(first, a).checked, true)
const next = togglePage(first, [b[0]], true)
assert.deepEqual([...next].sort(), ['A17', 'B04'])
assert.equal(pageCheckState(next, [...b].reverse()).mixed, true)
assert.deepEqual([...togglePage(next, b, false)], ['A17'])
assert.equal(pageCheckState(next, [a[1]]).disabled, true)
assert.deepEqual([...first], ['A17'])
