import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {ActionBar,moveIndex} from '@aideal/ui'
assert.equal(moveIndex([false,true,false],0,1),2)
assert.equal(moveIndex([false,true,false],0,-1),2)
assert.equal(moveIndex([true,true],0,1),-1)
assert.equal(moveIndex([],0,1),-1)
const items = ['上一单','退款','下一单'].map((label,i)=>({label,id:String(i),run(){},disabled:i===1}))
const html = render(h('main',{},...['A17','B04'].map(label=>h(ActionBar,{label,items}))))
const ids = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size,2)
for (const id of ids) assert.ok(html.includes('id="'+id+'"'))
assert.equal(html.match(/tabindex="0"/gi).length,2)
