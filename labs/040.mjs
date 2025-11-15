import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {checkSummary,RadioGroup,Checkbox} from '@aideal/ui'
const options = ['键盘','支架','转接头'].map((label,i)=>({label,value:String(i),disabled:i===2}))
assert.equal(checkSummary(options,['0','2']).mixed,true)
assert.equal(checkSummary([],[]).all,false)
assert.equal(checkSummary([options[2]],['2']).empty,true)
const original = ['0','1','2']
assert.deepEqual(checkSummary(options,original).toggle(),['2'])
assert.equal(original.length,3)
const html = render(h('form',null,...['退款','送货'].map(label=>h(RadioGroup,{label,options,value:'0',onChange(){}}))))
const names = [...html.matchAll(/name="([^"]+)"/g)].map(m=>m[1])
assert.equal(names.length,6)
assert.equal(new Set(names).size,2)
assert.match(render(h(Checkbox,{label:'全部',checked:false,mixed:true,onChange(){}})),/aria-checked="mixed"/)

await import('./040-extra.mjs')
