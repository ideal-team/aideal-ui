import assert from 'node:assert/strict'
import { createPartSession } from '@aideal/ui'
const bytes = new TextEncoder().encode('0123456789')
const session = createPartSession('A17-photo', 10, 4)
session.put(0, bytes.slice(0, 4))
session.put(2, bytes.slice(8))
assert.throws(() => session.finish(() => true), /缺片/)
assert.deepEqual(session.missing(), [1])
for (const i of session.missing()) session.put(i, bytes.slice(i * 4, i * 4 + 4))
assert.throws(() => session.put(0, new Uint8Array(4)), /冲突/)
assert.throws(() => session.finish(() => false), /检查失败/)
let checks = 0
const accept = data => { checks++; return new TextDecoder().decode(data) === '0123456789' }
const first = session.finish(accept)
assert.equal(session.finish(accept), first)
assert.equal(checks, 1)
