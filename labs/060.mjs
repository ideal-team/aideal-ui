import assert from 'node:assert/strict'
import { pageRows } from '@aideal/ui'
const amounts = [12, 8, 90, 20]
const read = (rows, page, keep = () => true) => pageRows(rows, keep, (a, b) => b - a, page, 2)
assert.deepEqual(read(amounts, 1).rows, [90, 20])
assert.equal(read([...amounts, 30], 3).page, 3)
assert.equal(read(amounts, 3).page, 2)
assert.deepEqual(read(amounts, 2, n => n > 12).rows, [90, 20])
assert.deepEqual(read([], 7), { page: 1, pages: 1, total: 0, rows: [] })
assert.deepEqual(amounts, [12, 8, 90, 20])
assert.throws(() => pageRows([], Boolean, () => 0, 1, 0), RangeError)

await import('./060-extra.mjs')
