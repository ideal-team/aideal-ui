import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Input,TextArea,searchKey} from '@aideal/ui'
assert.equal(searchKey('Enter',true,false,13),false)
assert.equal(searchKey('Enter',false,true,13),false)
assert.equal(searchKey('Enter',false,false,229),false)
assert.equal(searchKey('Enter',false,false,13),true)
assert.equal(searchKey('x',false,false,88),false)
assert.equal(Input.TextArea,TextArea)
assert.match(render(h(Input,{value:'',defaultValue:'旧备注',disabled:true})),/value=""/)
const note = render(h(Input.TextArea,{defaultValue:'南\n站',maxHeight:96}))
assert.match(note,/max-height:96px/)
assert.match(note,/南\n站/)
