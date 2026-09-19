import assert from 'node:assert/strict'
import {replyGate} from '@aideal/ui'
const history=[]
let clean=0
const gate=replyGate('orders',x=>history.push(x))
const a=gate.begin('A',()=>clean++)
a.emit('delta','已保留')
a.signal.addEventListener('abort',()=>a.emit('delta','不要写'))
const b=gate.begin('B')
assert.equal(a.signal.aborted,true)
assert.equal(a.emit('done'),false)
assert.equal(history.at(-2).text,'已保留')
assert.equal(history.at(-2).state,'stop')
assert.equal(history.at(-1).id,'B')
b.emit('delta','新的回答')
assert.equal(a.emit('delta','迟到'),false)
assert.equal(history.at(-1).text,'新的回答')
assert.equal(history.at(-1).seq,1)
b.emit('done')
gate.stop()
gate.stop()
assert.equal(clean,1)
