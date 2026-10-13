import assert from 'node:assert/strict'
import {ledger} from '../examples/orders/ledger.mjs'
const r={key:'apply-7',ids:['A17','B04'],reason:'退回',cents:21000}
const store=ledger()
assert.throws(()=>store.submit(r,true),/丢失/)
assert.equal(store.history().length,1)
assert.equal(store.submit(r).receipt,'RF-0001')
assert.throws(()=>store.submit({...r,cents:1}),/绑定/)
assert.equal(store.history().length,1)
assert.equal(store.submit({...r,key:'apply-8',ids:['C29']}).receipt,'RF-0002')
r.ids.reverse()
assert.deepEqual(store.history()[0].request.ids,['A17','B04'])
