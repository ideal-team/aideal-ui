import assert from 'node:assert/strict'
import {delegateEvent} from '@aideal/ui'
const calls = []
const slot = {current: id => calls.push('甲/'+id)}
const relay = delegateEvent(slot)
const stale = slot.current
const queue = [() => relay('A17')]
slot.current = id => calls.push('乙/'+id)
queue.shift()()
assert.deepEqual(calls, ['乙/A17'])
stale('B04')
assert.equal(calls[1], '甲/B04')
