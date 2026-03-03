import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { VirtualTree } from '@aideal/ui'
const children = Array.from({ length: 2000 }, (_, i) => ({ id: String(i), label: '店' + i }))
const props = { treeData: [{ id: 'root', label: '全部', children }], label: '门店', expandedKeys: ['root'],
  checkedKeys: ['1999'], onExpand() {}, onCheck() {}, height: 192 }
const html = render(h(VirtualTree, props))
assert.match(html, /aria-checked="mixed"/)
assert.doesNotMatch(html, /店1999/)
assert.equal(html.match(/role="treeitem"/g).length, 8)
assert.match(html, /aria-activedescendant="([^"]+)"[^>]*>.*id="\1"/)
assert.throws(() => render(h(VirtualTree, { ...props, height: 20 })), /至少容纳一行/)
