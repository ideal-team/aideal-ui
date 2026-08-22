import assert from 'node:assert/strict'
import {Bubble} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const html=render(h(Bubble,{parts:[
  {kind:'text',text:'第一行\n第二行'},
  {kind:'code',text:'<button>退款</button>'+'x'.repeat(200)},
  {kind:'error',text:'连接中断'}
]}))
assert.doesNotMatch(html,/<button>/)
assert.match(html,/&lt;button&gt;退款/)
assert.match(html,/tabindex="0"/i)
assert.match(html,/overflow-x:auto/)
assert.match(html,/role="status"/)

await import('./110-extra.mjs')
