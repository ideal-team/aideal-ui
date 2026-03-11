import assert from 'node:assert/strict'
import { changeLevel, storeLeaves, Cascader } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const nodes = [
  { id: 'east', label: '华东', children: [{ id: 'E01', label: '中心店' }] },
  { id: 'south', label: '华南', children: [{ id: 'S08', label: '中心店' }] },
]
const path = changeLevel(['east', 'E01'], 0, 'south')
assert.deepEqual(path, ['south'])
assert.deepEqual(storeLeaves(nodes), [
  { value: 'E01', label: '华东 / 中心店' }, { value: 'S08', label: '华南 / 中心店' },
])
const html = renderToStaticMarkup(h(Cascader, { label: '区域', options: nodes, value: path, onChange() {} }))
assert.doesNotMatch(html, /E01/)
assert.match(html, /S08/)
