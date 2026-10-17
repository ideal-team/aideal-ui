import assert from 'node:assert/strict'
import {routing} from '../examples/orders/departments.mjs'
import {ledger} from '../examples/orders/ledger.mjs'
assert.throws(()=>routing('门店组','D2'),/编号/)
const entry={key:'req-1',ids:['A17','B04'],cents:21000,reason:'退回',...routing('D2',' 交小南复核 ')}
const db=ledger(true)
assert.throws(()=>db.submit({...entry,department:'门店组'}),/编号/)
assert.equal(db.history().length,0)
assert.throws(()=>db.submit(entry,true),/丢失/)
const {request}=db.submit(entry)
assert.equal(request.department,'D2')
assert.equal(request.note,'交小南复核')
assert.deepEqual(request.ids,['A17','B04'])
assert.equal(db.history().length,1)
