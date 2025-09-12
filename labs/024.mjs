import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { joinRefs,FocusField } from '@aideal/ui'
const obj = {current:null}, seen = []
let focus = 0
const a = { focus() {focus++} }
const attach = joinRefs(obj, n => {seen.push(n)}, () => () => {seen.push('clean')})
const clear = attach(a)
obj.current.focus()
assert.equal(focus,1)
clear()
clear()
assert.equal(obj.current,null)
assert.deepEqual(seen,[a,'clean',null])
const release = attach(a)
obj.current = {}
release()
assert.ok(obj.current)
assert.match(render(h(FocusField,{label:'折扣'})),/折扣<input/)
