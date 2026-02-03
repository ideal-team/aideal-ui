import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Pagination, pageButtons } from '@aideal/ui'
const nav = (total, current) => render(h(Pagination, { total, current, pageSize: 20, onChange() {} }))
assert.deepEqual(pageButtons(2000000, 15, 20).numbers, [1, 14, 15, 16, 100000])
assert.match(nav(80, 5), /aria-current="page">4<\/button>/)
assert.equal(nav(0, 1).match(/disabled=""/g).length, 3)
assert.equal(nav(2000000, 15).match(/<button/g).length, 7)
assert.throws(() => pageButtons(1, 1, 0), RangeError)
