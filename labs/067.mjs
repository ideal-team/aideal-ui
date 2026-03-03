import assert from 'node:assert/strict'
import { revealRow, rowWindow } from '@aideal/ui'
const top = revealRow(1999, 32, 0, 192)
assert.equal(top, 63808)
const { start, end } = rowWindow(2000, 32, top, 192)
assert.ok(start <= 1999 && 1999 < end)
assert.equal(revealRow(1998, 32, top, 192), top)
assert.equal(revealRow(0, 32, top, 192), 0)

await import('./067-extra.mjs')
