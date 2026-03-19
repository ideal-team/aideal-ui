import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Trigger, Popconfirm } from '@aideal/ui'
let calls = 0
const confirm = render(h(Popconfirm, { label: '移除凭证', question: '确定移除？', onConfirm: async () => { calls++ } }))
assert.match(confirm, /aria-expanded="false"/)
assert.doesNotMatch(confirm, /确定移除/)
assert.equal(calls, 0)
assert.match(render(h(Trigger, { label: '查看' }, () => '内容')), /type="button"/)
