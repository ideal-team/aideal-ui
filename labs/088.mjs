import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nextVersion } from '../tools/version-policy.mjs'
const text = readFileSync('release/focus.md','utf8')
const [,changes,summary] = text.split(/^---$/m)
const base = {ui:'0.1.0',tokens:'0.1.0',icons:'0.4.0'}
const preview = {...base}
for(const [,name,level] of changes.matchAll(/^"@aideal\/(\w+)": (minor|patch)$/gm)){
  preview[name] = nextVersion(base[name],[level==='minor'?'feature':'fix']) + '-next.0'
}
assert.match(summary,/键盘/)
assert.match(summary,/锁回/)
assert.equal(preview.icons,base.icons)
assert.equal(preview.ui,'0.2.0-next.0')
assert.equal(preview.tokens,preview.ui)
console.log(preview, {uiDependencies:{'@aideal/tokens':preview.tokens}})
