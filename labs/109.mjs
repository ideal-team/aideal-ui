import assert from 'node:assert/strict'
import {beginReply,reduceReply} from '@aideal/ui'
const start=beginReply('orders','r1')
const send=(seq,text,kind='delta')=>({chat:'orders',id:'r1',seq,kind,text})
const events=[send(2,'到'),send(1,'收'),send(1,'收'),
  {...send(2,'误'),chat:'other'},{...send(2,'误'),id:'old'},send(2,'到'),send(3,'','done')]
const result=events.reduce(reduceReply,start)
assert.deepEqual(result,{...start,text:'收到',seq:3,state:'done'})
assert.equal(reduceReply(result,send(4,'误')),result)
assert.equal(start.text,'')
const failed=reduceReply(reduceReply(start,send(1,'暂存')),send(2,'断流','error'))
assert.equal(failed.text,'暂存')
assert.equal(failed.error,'断流')
