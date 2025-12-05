import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {chooseEntry,StoreFields,indexOptions} from '@aideal/ui'
const options = [{value:17,label:'南站东广场 17'},{value:18,label:'南站西广场 18'}]
const note = '北门快递柜'
const html = render(h(StoreFields,{options,note,value:18,onNote(){},onChange(){}}))
assert.match(html,/value="北门快递柜"/)
assert.match(html,/value="n:18" selected=""/)
assert.equal(indexOptions(options)(note),undefined)
assert.equal(indexOptions(options)('n:18'),18)
for (const [free,expected] of [[true,'AutoComplete'],[false,'NativeSelect']]) {
  assert.equal(chooseEntry(free),expected)
}
