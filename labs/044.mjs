import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {optionKey,indexOptions,NativeSelect} from '@aideal/ui'
const values = [1,'1','','n:1',0]
const options = values.map(value=>({value,label:typeof value+String(value)}))
const decode = indexOptions([...options].reverse())
for(const value of [...values,null]) assert.equal(decode(optionKey(value)),value)
assert.equal(decode('n:999'),undefined)
assert.throws(()=>indexOptions([...options,options[0]]),/重复/)
assert.throws(()=>optionKey(Number.MAX_SAFE_INTEGER+1),/安全整数/)
assert.match(render(h(NativeSelect,{label:'门店',options,value:'1',onChange(){}})),/value="s:1" selected=""/)
