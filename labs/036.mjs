import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Icon,RemovableTag,Typography,Link} from '@aideal/ui'
const html = render(h('section',null,h(Typography,{as:'h2'},'退款明细'),
  ...['键盘，黑色','键盘，白色'].map(label=>h(RemovableTag,{label,onRemove(){}})),
  h(Link,{href:'/help'},'查看订单指南')))
assert.match(html,/aria-label="删除键盘，黑色"/)
assert.match(html,/aria-label="删除键盘，白色"/)
assert.equal(html.match(/aria-hidden="true"/g).length,3)
assert.doesNotMatch(html,/role="img"/)
assert.throws(()=>render(h(Icon,{glyph:'!',label:' '})),/需要名称/)
assert.match(render(h(Icon,{glyph:'!',label:'凭证已过期'})),/role="img"/)

await import('./036-extra.mjs')
