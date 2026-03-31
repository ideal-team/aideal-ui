import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Upload, createUploadQueue } from '@aideal/ui'
const queue = createUploadQueue(1, async () => { throw Error('模拟失败') })
const files = ['a', 'b'].map(id => ({ id, name: '图片.png' }))
for (const file of files) queue.add(file.id, new File(['图'], file.name))
await new Promise(r => setImmediate(r))
const html = render(h(Upload, { label: '凭证', queue, files, onChange() {} }))
assert.match(html, /type="file"/)
assert.equal(html.match(/上传失败/g).length, 2)
assert.match(html, /重试第 2 个文件 图片.png/)
assert.match(html, /移除第 1 个文件 图片.png/)
queue.clear()
