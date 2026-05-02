import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { Preview } from '../quality/preview.mjs'
const render = prefix => renderToString(h(Preview, { prefix }))
const initial = render('order')
assert.equal(render('order'), initial)
assert.notEqual(render('client'), initial)
assert.match(initial, /<label for="([^"]+)">订单号<\/label><input id="\1"/)
assert.match(initial, /预览 0 次/)
