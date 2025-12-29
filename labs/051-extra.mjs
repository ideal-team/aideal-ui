import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {App,useApp,createAppFeedback} from '@aideal/ui'
assert.equal(App.useApp,useApp)
function Inspector(){return h('span',null,typeof useApp().message)}
assert.match(render(h(App,null,h(Inspector))),/<span>function<\/span>/)
assert.throws(()=>render(h(Inspector)),/上层的 App/)
let left = [], right = []
const a = createAppFeedback(items=>{left=items},2)
const b = createAppFeedback(items=>{right=items},2)
for (const host of [a,b]) host.api.notification({key:'A',message:'上传中',duration:0})
a.api.message('B',{key:'B',duration:0})
a.api.notification({key:'A',message:'关联失败',duration:0})
assert.equal(left[0].text,'关联失败')
assert.equal(right[0].text,'上传中')
a.api.message('C',{key:'C',duration:0})
assert.deepEqual(left.map(item=>item.id),['B','C'])
assert.ok(left.every(item=>item.dismissible))
a.api.destroy('B')
assert.deepEqual(left.map(item=>item.id),['C'])
a.api.destroy()
assert.deepEqual(left,[])
assert.equal(right.length,1)
b.api.destroy()
assert.throws(()=>createAppFeedback(()=>{},0),/通知容量/)
