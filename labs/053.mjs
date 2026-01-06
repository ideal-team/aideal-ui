import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Button,Input,Switch,ConfigProvider,auditControlExamples} from '@aideal/ui'
const rows = [{name:'Button',prop:'htmlType'},{name:'Input',prop:'value'},{name:'Switch',prop:'checked'}]
assert.deepEqual(auditControlExamples(rows),[])
assert.deepEqual(auditControlExamples([rows[0],{name:'Switch',prop:'busy'}]),
  ['Switch.busy 应改用 checked','Input 缺少示例'])
const samples = [[Button,{children:'预览'},'button'],[Input,{'aria-label':'备注'},'input'],[Switch,{label:'通知'},'button']]
for (const [Component,props,tag] of samples) {
  const view = extra=>render(h(ConfigProvider,{disabled:true},h(Component,{...props,...extra})))
  assert.ok(view({}).includes('<'+tag+' '))
  assert.match(view({}),/ disabled=""/)
  assert.doesNotMatch(view({disabled:false}),/ disabled=""/)
  if(Component===Button) {
    assert.match(view({disabled:false,loading:true}),/ disabled=""/)
    assert.match(view({disabled:false}),/type="button"/)
  }
}
