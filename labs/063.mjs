import assert from 'node:assert/strict'
import { rowWindow } from '@aideal/ui'
assert.deepEqual(rowWindow(10000, 40, 65, 100, 0),
  { start: 1, end: 5, before: 40, after: 399800 })
for (const count of [0, 1, 10000, 100000]) {
  for (const top of [-20, 0, 65, 400, 9e7]) {
    const { start, end, before, after } = rowWindow(count, 40, top, 400)
    assert.ok(end - start <= 15)
    assert.equal(before + (end - start) * 40 + after, count * 40)
    if (top === 9e7) assert.equal(end, count)
  }
}
