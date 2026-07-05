import assert from 'node:assert/strict'
import {buildContext} from '../tools/context.mjs'
const files=buildContext()
const index=files.get('llms.txt')
assert.ok(Buffer.byteLength(index)<1800)
assert.match(index,/Input\.TextArea\.json/)
const page=JSON.parse(files.get('Input.TextArea.json'))
assert.equal(page.version,'0.1.0')
assert.match(files.get(page.samples[0]),/<Input\.TextArea/)
assert.ok(!files.has('button-busy.tsx'))
for(const text of files.values()) assert.doesNotMatch(text,/CSDN|部署凭据|投稿工具|\/Users\//)

await import('./098-extra.mjs')
