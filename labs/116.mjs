import assert from 'node:assert/strict'
import {frameText,nearBottom} from '@aideal/ui'
const scheduled=[],drawn=[]
const frame=frameText(x=>drawn.push(x),cb=>scheduled.push(cb),()=>{})
frame.push('退')
frame.push('款')
frame.push('中')
assert.equal(scheduled.length,1)
scheduled[0]()
assert.deepEqual(drawn,['退款中'])
frame.push('丢弃')
frame.cancel()
frame.push('完成')
scheduled[1]()
assert.deepEqual(drawn,['退款中'])
frame.flush()
assert.deepEqual(drawn,['退款中','完成'])
assert.equal(nearBottom(1000,200,798.5),true)
assert.equal(nearBottom(1000,200,510),false)
