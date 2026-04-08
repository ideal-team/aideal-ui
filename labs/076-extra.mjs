import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Listy, InfiniteScroll } from '@aideal/ui'
const html = render(h(Listy, { groups: [{ day: '六月', files: ['六月', 'B04'] }], height: 320,
  label: '凭证历史', renderFile: id => h('a', { href: '#' + id }, id) }))
assert.match(html, /data-item="group:六月"/)
assert.match(html, /data-item="file:六月"/)
assert.match(html, /href="#B04"/)
assert.match(render(h(InfiniteScroll, { cursor: null, load: async () => {} })), /已到末尾/)
assert.match(render(h(InfiniteScroll, { cursor: 'next', load: async () => {}, manual: true })), /加载更多/)
