import assert from 'node:assert/strict'
import { Modal, Drawer, requestDialogClose } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const trace = []
const parent = { open: true, title: '确认退款', onClose: () => trace.push('退款') }
const child = { open: true, title: '门店', onClose: () => trace.push('门店') }
const html = renderToStaticMarkup(h(Modal, parent, h(Drawer, child, '东湖店')))
assert.match(html, /<dialog aria-labelledby="([^"]+)"[^>]*><h2 id="\1">确认退款/)
assert.equal(html.match(/<dialog/g).length, 2)
for (const props of [child, parent]) {
  requestDialogClose({ preventDefault() { trace.push('接管') }, stopPropagation() { trace.push('停止') } }, props.onClose)
}
assert.deepEqual(trace, ['接管', '停止', '门店', '接管', '停止', '退款'])
