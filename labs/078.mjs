import assert from 'node:assert/strict'
import { tourRect } from '@aideal/ui'
const box = left => ({ left, right: left + 80, top: 15, bottom: 45 })
const before = tourRect(box(20)), after = tourRect(box(210))
assert.equal(after.left - before.left, 190)
assert.equal(after.width, before.width)
assert.equal(tourRect(null), null)
assert.equal(tourRect({ ...box(20), bottom: 15 }), null)
