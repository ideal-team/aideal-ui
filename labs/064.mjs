import assert from 'node:assert/strict'
import { heightIndex } from '@aideal/ui'
const make = (a, b) => heightIndex([
  { id: 'A', height: a }, { id: 'B', height: b }, { id: 'C', height: 40 },
])
const list = make(40, 40)
assert.equal(list.anchor(40).id, 'B')
const mark = list.anchor(50)
assert.deepEqual(mark, { id: 'B', inside: 10 })
assert.equal(make(90, 40).restore(mark, 50, 30), 100)
assert.equal(make(90, 6).restore(mark, 50, 30), 95)
assert.equal(heightIndex([]).restore(mark, 50, 30), 0)

await import('./064-extra.mjs')
