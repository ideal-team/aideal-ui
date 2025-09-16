import assert from 'node:assert/strict'
import {listenOutside} from '@aideal/ui'
const listeners = new Set()
const doc = {
  addEventListener:(_,fn) => listeners.add(fn),
  removeEventListener:(_,fn) => listeners.delete(fn)
}
const trigger = {ownerDocument:doc}, panel = {ownerDocument:doc}
function down(...path) {for (const fn of listeners) fn({composedPath:()=>path})}
let closed = 0
const stop = listenOutside([trigger,panel],() => closed++)
down({},panel,doc)
down(trigger,doc)
assert.equal(closed,0)
down({},doc)
assert.equal(closed,1)
stop()
down({},doc)
assert.equal(closed,1)
assert.throws(() => listenOutside([trigger,{ownerDocument:{}}],()=>{}))
