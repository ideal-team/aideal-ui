import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Form, createFormStore, submitGate } from '@aideal/ui'
const store = createFormStore({ name: '张三' })
const page = renderToStaticMarkup(h(Form, { store, onFinish: async () => {} },
  h(Form.Item, { name: 'name', label: '收件人' })))
assert.match(page, /<label for="([^"]+)">收件人<\/label><input[^>]*id="\1"/)
const submit = submitGate()
let calls = 0
const job = async () => { calls++; throw Error('模拟失败') }
const a = submit(job), b = submit(job)
await assert.rejects(a, /模拟失败/)
assert.equal(await b, false)
assert.equal(await submit(async () => { calls++ }), true)
assert.equal(calls, 2)

await import('./057-extra.mjs')
