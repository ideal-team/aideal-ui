import assert from 'node:assert/strict'
import {checkSources} from '../tools/examples.mjs'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Button} from '@aideal/ui'
const start="import {Button} from '@aideal/ui'\n"
const end="\nconst slot:React.ReactElement = <Preview />"
const order='export function Preview({orderId}:{orderId:string}){return <Button>{orderId}</Button>}'
const samples=[
  start+order,
  start+order+end,
  start+'export const Other=()=><Button>预览</Button>'+end,
  start+'export const Preview=()=>({amount:10})'+end,
  start+'export const Preview=()=><Button htmlType="submit">预览</Button>'+end
]
const [alone,missing,name,value,wrong]=checkSources(samples)
assert.deepEqual(alone,[])
assert.ok(missing.some(x=>x.message.includes('orderId')))
assert.ok(name.some(x=>x.message.includes('Preview')))
assert.ok(value.length)
assert.deepEqual(wrong,[])
const isPreview=props=>/\stype="button"/.test(render(h(Button,props,'预览')))
assert.equal(isPreview({htmlType:'submit'}),false)
assert.equal(isPreview({}),true)
