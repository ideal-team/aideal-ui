import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Tree, checkBranch } from '@aideal/ui'
const east = { id: 'east', label: '华东', children: [{ id: 'sh', label: '上海' }, { id: 'hz', label: '杭州' }] }
const props = { treeData: [east], label: '参与门店', expandedKeys: [], checkedKeys: ['sh'], onExpand() {}, onCheck() {} }
assert.deepEqual(checkBranch(east, ['sh', 'bj']), ['sh', 'bj', 'hz'])
assert.deepEqual(checkBranch(east, ['sh', 'hz', 'bj']), ['bj'])
const html = render(h(Tree, props))
assert.match(html, /aria-checked="mixed"/)
assert.doesNotMatch(html, /杭州/)
assert.match(render(h(Tree, { ...props, expandedKeys: ['east'] })), /杭州/)
