import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Tabs,Segmented,survivingTab} from '@aideal/ui'
const before = ['A','B','C']
assert.equal(survivingTab(before,['A','C'],'B'),'C')
assert.equal(survivingTab(before,['A','B'],'C'),'B')
assert.equal(survivingTab(before,[],'C'),undefined)
const items = before.map(id=>({id,label:id,content:id+'详情'}))
const html = render(h(Tabs,{label:'订单',items}))
const panels = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(m=>m[1])
assert.equal(panels.length,3)
for (const id of panels) assert.ok(html.includes('id="'+id+'"'))
assert.equal(html.match(/aria-selected="true"/g).length,1)
const group = render(h(Segmented,{label:'周期',value:'day',options:[{label:'天',value:'day'}],onChange(){}}))
assert.match(group,/type="radio"/)
assert.doesNotMatch(group,/tabpanel/)
