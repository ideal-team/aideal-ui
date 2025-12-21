import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {RefundDetails,orderTimeline} from '@aideal/ui'
const events = [
  {id:'a',at:'2025-06-01T02:00:00Z',text:'已退款'},
  {id:'b',at:'2025-06-01T09:00:00+08:00',text:'收到申请'}
]
assert.deepEqual(orderTimeline(events).map(e=>e.id),['b','a'])
assert.equal(events[0].id,'a')
assert.throws(()=>orderTimeline([{...events[0],at:'2025-06-01'}]),/时区/)
const view = person=>render(h(RefundDetails,{cents:0,status:'完成',person,events}))
assert.match(view({id:'1',name:'甲',src:'/old.jpg'}),/0.00.*收到申请.*已退款/)
assert.doesNotMatch(view({id:'2',name:'乙'}),/old.jpg|甲|暂无/)

await import('./049-extra.mjs')
