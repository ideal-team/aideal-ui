import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Flex,Grid,Space,Button} from '@aideal/ui'
function checkout(draft){
  return render(h(Flex,{justify:'space-between'},'￥48',h(Space,{gap:8},
    h(Button,null,'撤销'),draft && h(Button,null,'保存草稿'),
    h(Button,{htmlType:'submit'},'提交'))))
}
assert.match(checkout(true),/撤销.*保存草稿.*提交/)
const compact = checkout(false)
assert.equal(compact.match(/<button/g).length,2)
assert.match(compact,/gap:8px/)
assert.doesNotMatch(compact,/margin|保存草稿|order:/)
assert.match(render(h(Grid,{min:200},'明细')),/min\(100%, 200px\)/)
assert.throws(()=>render(h(Grid,{min:0},'明细')),/列宽/)

await import('./037-extra.mjs')
