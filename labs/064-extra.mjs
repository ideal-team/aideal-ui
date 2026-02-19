import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { VirtualList, measuredSlice } from '@aideal/ui'
assert.deepEqual(measuredSlice([0, 40, 96, 120], 40, 56, 0),
  { start: 1, end: 2, before: 40, after: 24 })
assert.deepEqual(measuredSlice([0], 0, 10), { start: 0, end: 0, before: 0, after: 0 })
const html = render(h(VirtualList, {
  data: Array.from({ length: 1000 }, (_, i) => String(i)),
  itemKey: id => id, itemHeight: 40, height: 240, measure: true, 'aria-label': '订单',
}, row => row))
assert.equal(html.match(/role="listitem"/g).length, 8)
assert.match(html, /aria-setsize="1000"/)
assert.doesNotMatch(html, /data-item="999"/)
