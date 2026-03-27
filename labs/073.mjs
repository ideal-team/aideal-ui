import assert from 'node:assert/strict'
import { moveDay, monthCache } from '@aideal/ui'
const leap = moveDay('2024-02-28', 1)
assert.equal(leap, '2024-02-29')
assert.equal(moveDay(leap, 1), '2024-03-01')
assert.equal(moveDay('2025-01-01', -1), '2024-12-31')
let requests = 0
const cache = monthCache(async month => {
  if (++requests === 1) throw Error('模拟断线')
  return month
})
const first = cache.read(leap)
assert.equal(cache.read('2024-02-01'), first)
await assert.rejects(first, /模拟断线/)
assert.equal(await cache.read(leap), '2024-02')
assert.equal(await cache.read(leap), '2024-02')
assert.equal(requests, 2)

await import('./073-extra.mjs')
