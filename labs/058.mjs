import assert from 'node:assert/strict'
import { editAddressIds } from '@aideal/ui'
const add = id => ({ op: 'add', id })
const ids = editAddressIds(['a'], add('b'))
const values = { 'address.a.zip': '200000', 'address.b.zip': '1' }
const errors = { b: '邮编长度错误' }
const moved = editAddressIds(ids, { op: 'move', id: 'b', to: 0 })
assert.equal(errors[moved[0]], '邮编长度错误')
assert.deepEqual(moved.map(id => values['address.' + id + '.zip']), ['1', '200000'])
assert.deepEqual(ids, ['a', 'b'])
assert.deepEqual(editAddressIds(moved, { op: 'remove', id: 'a' }), ['b'])
assert.throws(() => editAddressIds(moved, add('b')), /重复/)

await import('./058-extra.mjs')
