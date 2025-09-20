import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {ResizeObserver} from '@aideal/ui'
let count=0
assert.equal(render(h(ResizeObserver,{onWidth:()=>count++},'折扣')),'<div>折扣</div>')
assert.equal(count,0)
