import assert from 'node:assert/strict'
import { Dropdown, nextMenuItem, placeLayer } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
assert.equal(nextMenuItem(0, -1, 3), 2)
assert.equal(nextMenuItem(2, 1, 3), 0)
assert.equal(nextMenuItem(-1, 1, 0), -1)
const html = renderToStaticMarkup(h(Dropdown, { label: '更多', items: [{ label: '下载', run() {} }] }))
assert.match(html, /aria-haspopup="menu"/)
assert.match(html, /aria-expanded="false"/)
const p = placeLayer({ left: 310, right: 320, top: 210, bottom: 230 },
  { width: 180, height: 100 }, { width: 320, height: 240 })
assert.equal(p.side, 'top')
assert.equal(p.left, 140)

await import('./071-extra.mjs')
