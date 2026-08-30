import assert from 'node:assert/strict'
import {Attachments,selectAttachments,ConfigProvider} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const a=new File(['a'],'凭证'),b=new File(['b'],'凭证')
const large=new File(['large'],'另一张')
const result=selectAttachments([large,a,b,b],2,1)
assert.deepEqual(result.accepted,[a,b])
assert.deepEqual(result.rejected.map(x=>x.reason),['文件过大','数量已满'])
const items=[{id:'a',file:a},{id:'b',file:b}]
const html=render(h(ConfigProvider,{disabled:true},h(Attachments,{items,onAdd(){},onRemove(){}})))
assert.match(html,/type="file"/)
assert.match(html,/移除第 2 个附件 凭证/)
assert.equal((html.match(/ disabled=""/g)||[]).length,3)
