import assert from 'node:assert/strict'
import { pixelBounds } from '../quality/pixels.mjs'
const base = new Uint8Array(4 * 10 * 6)
const changed = base.slice()
assert.equal(pixelBounds(base, changed, 10), null)
changed[(2 * 10 + 3) * 4] = 255
changed[(4 * 10 + 5) * 4 + 3] = 255
assert.deepEqual(pixelBounds(base, changed, 10), { x: 3, y: 2, width: 3, height: 3 })
assert.throws(() => pixelBounds(base, changed.slice(4), 10), /尺寸/)
