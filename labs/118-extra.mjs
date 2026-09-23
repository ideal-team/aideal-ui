import assert from 'node:assert/strict'
import {Sources,ThoughtChain} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const cards=[{id:'Button',version:'0.1.0',title:'按钮'}]
const sources=render(h(Sources,{cards,version:'0.1.0',ids:['Button','Modal','Button']}))
assert.equal((sources.match(/<a /g)||[]).length,1)
assert.match(sources,/匹配 1 \/ 2/)
assert.match(sources,/来源未核实/)
assert.match(sources,/aria-expanded="false"/)
const listId=sources.match(/aria-controls="([^"]+)"/)[1]
assert.ok(sources.includes('id="'+listId+'" hidden=""'))
const items=[
  {key:'lookup',title:'查找组件',status:'success',detail:'命中 Button'},
  {key:'verify',title:'验证示例',status:'error'}
]
const progress=render(h(ThoughtChain,{items}))
assert.match(progress,/验证示例 · 失败/)
assert.match(progress,/已完成 1/)
assert.match(progress,/role="status"/)
