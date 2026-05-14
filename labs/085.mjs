import assert from 'node:assert/strict'
import { bundleCost, enforceSize } from '../quality/size.mjs'
const primary = await bundleCost()
assert.ok(primary.css > 0)
assert.equal(primary.chat, false)
enforceSize(primary, 4096)
assert.throws(() => enforceSize(primary, 1), /主要来源/)
for (const extra of ['Icon', 'createMotion', 'Bubble']) {
  const result = await bundleCost(extra)
  console.log(extra, '相对 Button 新增 gzip 字节', result.gzip - primary.gzip, result)
  assert.equal(result.chat, extra === 'Bubble')
}
console.log('Button', primary)

await import('./085-extra.mjs')
