import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tools} from '../tools/validate.mjs'
import {search} from '../tools/search.mjs'
import {declarations} from '../tools/reader.mjs'
const guide=readFileSync('skills/aideal-ui/SKILL.md','utf8')
for(const t of tools)assert.ok(guide.includes('`'+t.spec.name+'`'))
assert.match(guide,/追问/)
assert.match(guide,/禁止虚构导出/)
assert.deepEqual(search('RefundWizard','0.1.0'),[])
assert.throws(()=>declarations().lookup('RefundWizard'),/未知导出/)
