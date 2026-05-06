import assert from 'node:assert/strict'
import { measure, percentile } from '../quality/bench.mjs'
assert.equal(percentile([5, 3, 1, 4, 2], 0.5), 3)
assert.equal(percentile(Array.from({ length: 20 }, (_, i) => i + 1), 0.95), 19)
const full = process.env.AD_BENCH === 'full'
const result = measure(full ? 10000 : 200, full ? 20 : 3)
assert.equal(result.all.tr, result.count + 1)
assert.equal(result.window.tr, 14)
assert.equal(measure(2, 1).window.tr, 3)
console.log(JSON.stringify(result, null, 2))
