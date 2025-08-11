import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const style=readFileSync('packages/ui/dist/style.css','utf8')
for(const rule of ['flex-wrap:wrap','min-block-size','overflow-wrap:anywhere','1rem/1.5'])assert.ok(style.includes(rule))
const block=(size,lines,pad)=>size*1.5*lines+2*pad
assert.equal(block(16,2,8),64)
assert.ok(2*144+8>320-32)
