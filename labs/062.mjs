import assert from 'node:assert/strict'
import { pinnedColumns } from '@aideal/ui'
const size = viewport => pinnedColumns([128, 96, 360], 2, viewport)
assert.equal(size(400).total, 584)
assert.equal(size(400).styles[1].insetInlineStart, 128)
assert.equal(size(320).pinned, 128)
assert.equal(size(240).pinned, 0)
assert.throws(() => pinnedColumns([-1], 1, 240), RangeError)
