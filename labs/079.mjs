import assert from 'node:assert/strict'
import { checkExit } from '../quality/report.mjs'
import { Modal, Drawer } from '@aideal/ui'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const state = { open: true, onClose() {} }
const html = renderToStaticMarkup(h(Modal, { ...state, title: '确认退款' },
  h(Drawer, { ...state, title: '门店资料' }, '东湖店')))
assert.equal([...html.matchAll(/aria-labelledby="([^"]+)"[^>]*><h2 id="\1">/g)].length, 2)
const log = [{ dialogs: 2 }, { dialogs: 1, focus: '核对门店' }, { dialogs: 0, focus: '预览退款' }]
checkExit(log)
assert.throws(() => checkExit([log[0], log[2]]), /内层/)
