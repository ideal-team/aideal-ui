import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const workflow=readFileSync('.github/workflows/verify.yml','utf8')
for(const gate of ['npm ci','node labs/004.mjs','npm test','pipefail','if: always()'])assert.ok(workflow.includes(gate))
const pkg=JSON.parse(readFileSync('packages/ui/package.json','utf8'))
assert.equal(pkg.exports['.'].import,'./dist/index.js')
assert.ok((await import('@aideal/ui')).Button)
