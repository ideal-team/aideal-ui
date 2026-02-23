import assert from 'node:assert/strict'
import { VirtualTable } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const rows = Array.from({ length: 10000 }, (_, i) => ({ id: 'order-' + (i + 1) }))
const html = renderToStaticMarkup(h(VirtualTable, {
  rows, rowKey: r => r.id, columns: [{ field: 'id', title: '订单号' }],
  caption: '全部订单', top: 1999 * 40, rowHeight: 40, height: 400,
}))
assert.match(html, /scope="col">订单号/)
assert.match(html, /aria-rowindex="2001"><td[^>]*><div[^>]*>order-2000</)
assert.match(html, /aria-rowcount="10001"/)
assert.equal(html.match(/aria-rowindex=/g).length, 15)
assert.doesNotMatch(html, />order-1</)
