import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Transition} from '@aideal/ui'
assert.equal(render(h(Transition,{open:false},'退款')),'')
assert.match(render(h(Transition,{open:true},'退款')),/data-step="open".*退款/)
