import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
assert.ok(read('docs/index.md').includes('src="./button-preview.tsx"'))
assert.match(read('docs/client.tsx'),/button-preview\.js/)
assert.match(read('artifacts/preview.css'),/\.ad-button/)
assert.ok(read('artifacts/preview.js').length>100)
