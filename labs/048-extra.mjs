import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {FloatButton,shouldShowBackTop} from '@aideal/ui'
assert.deepEqual([319,320,321].map(x=>shouldShowBackTop(x,320)),[false,true,true])
assert.equal(shouldShowBackTop(0,0),false)
const html = render(h(FloatButton,{label:'反馈问题',icon:'?',onClick(){}}))
assert.match(html,/type="button"/)
assert.match(html,/aria-label="反馈问题"/)
assert.match(html,/aria-hidden="true"/)
assert.throws(()=>render(h(FloatButton,{label:' ',onClick(){}})),/名称/)
assert.equal(render(h(FloatButton.BackTop,{root:null,target:null,label:'回顶'})),'')
