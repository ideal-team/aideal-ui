import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {AssistantPanel,findEntries} from '@aideal/ui'
import {sample} from '../tools/sample-tools.mjs'
import {version} from '../tools/rpc-tools.mjs'
import {checkFields} from '../tools/validate.mjs'
import {entries} from '../tools/search.mjs'
const good=sample('remarks'), dialog=sample('modal-open')
const report=checkFields({name:dialog.name,fields:'visible,onClose,title,children'})
const rows=[
  {name:good.name,version,description:entries.find(x=>x.name===good.name).description,
   example:good.source,verified:true,diagnosis:'公开声明编译通过，交互待验证'},
  {name:dialog.name,version,description:'退款确认',
   example:dialog.source.replace(' open ',' visible '),verified:false,diagnosis:report.hint}
]
const show=q=>render(h(AssistantPanel,{entries:findEntries(rows,q)}))
assert.match(show('多行'),/复制示例/)
assert.match(show('退款'),/modal-open/)
assert.doesNotMatch(show('退款'),/复制示例|<Modal/)
assert.match(show('未收录名'),/没有匹配资料/)
