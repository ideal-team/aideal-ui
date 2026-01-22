import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Form, FormItem, Input, createFormStore } from '@aideal/ui'
assert.equal(Form.Item, FormItem)
const field = h(FormItem, { label: '收件人', name: 'name' }, props => h(Input, props))
const html = render(h(Form, { store: createFormStore({ name: '王敏' }), onFinish: async () => {} }, field))
assert.match(html, /<label for="([^"]+)">收件人<\/label><input[^>]*id="\1"/)
assert.match(html, /value="王敏"/)
assert.throws(() => render(field), /需要放在 Form/)
