import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToString} from 'react-dom/server'
assert.equal(typeof document,'undefined')
const {Button}=await import('../.build/src/Button.js')
const view=renderToString(h('form',null,h(Button,null,'预览'),h(Button,{htmlType:'submit'},'确认')))
assert.match(view,/type="button"/)
assert.match(view,/type="submit"/)
console.log(view)
