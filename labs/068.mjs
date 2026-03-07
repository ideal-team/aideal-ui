import assert from 'node:assert/strict'
import { createLatest, mergeStoreOptions, Select } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const manager = createLatest()
let resolveFirst, options
const first = manager.run(() => new Promise(r => { resolveFirst = r }), page => { options = page })
await manager.run(async () => [{ value: '2', label: '东湖' }], page => { options = page })
resolveFirst([{ value: '1', label: '东门' }])
await first
assert.equal(options[0].value, '2')
const combined = mergeStoreOptions([{ value: '1', label: '东门' }], options)
const html = renderToStaticMarkup(h(Select, {
  label: '门店', options: combined, multiple: true, value: ['1', '2'], onChange() {},
}))
assert.equal(html.match(/selected=""/g).length, 2)
