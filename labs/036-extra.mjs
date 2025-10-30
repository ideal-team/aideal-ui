import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Tag,Divider,Typography,Link} from '@aideal/ui'
const html = render(h('section',null,
  h(Typography.Title,{level:2},'退款凭证'),
  h(Typography.Paragraph,null,h(Typography.Text,{strong:true,code:true},'A17')),
  h(Typography.Link,{href:'/proof/help'},'查看补交说明')))
assert.match(html,/<h2>退款凭证<\/h2>/)
assert.match(html,/<strong><code>A17<\/code><\/strong>/)
assert.equal(Typography.Link,Link)
assert.match(render(h(Typography.Paragraph,{rows:2},'摘要')),/-webkit-line-clamp:2/)
assert.doesNotMatch(render(h(Tag,null,'已付款')),/<button/)
assert.match(render(h(Tag,{onClose(){}},'退款中')),/aria-label="移除退款中"/)
assert.throws(()=>render(h(Tag,{onClose(){}},h('b',null,'自提'))),/closeLabel/)
assert.match(render(h(Divider)),/role="separator"/)
assert.doesNotMatch(render(h(Divider,{orientation:'vertical',decorative:true})),/role="separator"/)
assert.match(render(h(Divider,null,'历史记录')),/历史记录/)
