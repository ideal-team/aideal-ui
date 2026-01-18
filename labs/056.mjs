import assert from 'node:assert/strict'
import { createFieldRule } from '@aideal/ui'
const replies = new Map()
const rule = createFieldRule(
  x => /^\d{4}$/.test(x.code) ? '' : '应为四位数字',
  x => new Promise(resolve => replies.set(x.shop, resolve))
)
const first = rule.run({ code: '0123', shop: 'A' })
const second = rule.run({ code: '0123', shop: 'B' })
replies.get('B')('门店不匹配')
assert.deepEqual(await second, { kind: 'result', error: '门店不匹配' })
replies.get('A')('')
assert.equal((await first).kind, 'stale')
const third = rule.run({ code: '1234', shop: 'A' })
assert.equal((await rule.run({ code: '123', shop: 'A' })).error, '应为四位数字')
replies.get('A')('')
assert.equal((await third).kind, 'stale')
