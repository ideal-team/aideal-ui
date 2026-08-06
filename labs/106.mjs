import assert from 'node:assert/strict'
import {togglePage,mergeConfig,Form,createFormStore} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const rows=[{id:'A17'},{id:'B04'}]
const selected=togglePage(new Set(),rows.slice(0,1),true)
assert.deepEqual([...rows].reverse().filter(r=>selected.has(r.id)),[{id:'A17'}])
assert.equal(mergeConfig({disabled:true,theme:'dark'},{disabled:false}).disabled,false)
const validate=v=>v.trim()?'':'请填写退款理由'
assert.ok(validate('  '))
const html=renderToStaticMarkup(h(Form,{store:createFormStore({reason:''}),onFinish:async()=>{}},
  h(Form.Item,{name:'reason',label:'退款理由',validate})))
const id=html.match(/<label for="([^"]+)"/)[1]
assert.ok(html.includes('id="'+id+'"'))
