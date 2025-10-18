import assert from 'node:assert/strict'
import {createLatest} from '@aideal/ui'
const search = createLatest()
const shown = [], errors = [], writes = val=>shown.push(val)
let finishA, finishB, signalA
const a = search.run(signal=>{signalA=signal;return new Promise(done=>{finishA=done})},writes)
const b = search.run(()=>new Promise(done=>{finishB=done}),writes)
assert.equal(signalA.aborted,true)
finishB('南站')
await b
finishA('南')
await a
assert.deepEqual(shown,['南站'])
const absent = search.run(async()=>'迟到',writes)
search.cancel()
await absent
assert.deepEqual(shown,['南站'])
await search.run(async()=>{throw Error('断网')},writes,e=>errors.push(e.message))
await search.run(async()=>'恢复',writes)
assert.deepEqual(errors,['断网'])
assert.deepEqual(shown,['南站','恢复'])
