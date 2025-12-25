import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Result} from '@aideal/ui'
const view = state => render(h(Result,{state,retry(){},refresh(){}}))
assert.match(view({kind:'loading'}),/正在查询/)
assert.doesNotMatch(view({kind:'sending',sent:10}),/value=/)
const transfer = view({kind:'sending',sent:10,total:10})
assert.match(transfer,/value="100"/)
assert.doesNotMatch(transfer,/成功/)
assert.match(view({kind:'confirming'}),/等待服务端确认/)
assert.match(view({kind:'failed',message:'暂时无法连接'}),/alert.*重试/)
assert.match(view({kind:'ready',rows:[]}),/暂无.*重新查询/)
assert.match(view({kind:'ready',rows:[{id:'1',text:'凭证 A'}]}),/<li>凭证 A<\/li>/)

await import('./050-extra.mjs')
