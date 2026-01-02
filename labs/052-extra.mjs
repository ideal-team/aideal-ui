import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Watermark} from '@aideal/ui'
const html=render(h('main',null,h(Watermark,{text:'<样本>'},'甲'),h(Watermark,{text:'乙'},'乙')))
assert.equal(new Set([...html.matchAll(/pattern id="([^"]+)"/g)].map(x=>x[1])).size,2)
assert.ok(html.includes('&lt;样本&gt;')&&html.includes('pointer-events:none'))
