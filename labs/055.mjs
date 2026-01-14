import assert from 'node:assert/strict'
import { createFormStore, createRegistry } from '@aideal/ui'
const s = createFormStore({ zip: '01234', note: '无' })
const r = createRegistry(s)
const remove = r.register('zip', { id: 'zip-a' })
assert.throws(() => r.register('zip', { id: 'zip-b' }), /重复字段/)
remove()
assert.deepEqual(r.values(), {})
const dispose = r.register('zip', { id: 'zip-b' })
remove()
assert.deepEqual(r.values(), { zip: '01234' })
dispose()
assert.equal(r.entries().length, 0)
assert.equal(s.read('zip'), '01234')
