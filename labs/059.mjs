import assert from 'node:assert/strict'
import { Table } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const html = renderToStaticMarkup(h(Table, {
  rows: [{ id: 'A17', amount: 0 }, { id: 'B04', amount: null }],
  columns: [{ field: 'id', title: '订单号' }, { field: 'amount', title: '金额' }],
  caption: '退款订单', rowKey: r => r.id,
}))
assert.match(html, /<td>A17<\/td><td>0<\/td>/)
assert.match(html, /<td>B04<\/td><td>—<\/td>/)
assert.match(html, /<th scope="col">金额<\/th>/)
