import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {BorderBeam} from '@aideal/ui'
import {bundleCost} from '../quality/size.mjs'
const html=render(h(BorderBeam,{duration:0},'选中'))
assert.match(html,/pathLength="100"/)
assert.match(html,/选中/)
console.log('BorderBeam 增量 gzip 字节',(await bundleCost('BorderBeam')).gzip-(await bundleCost()).gzip)
