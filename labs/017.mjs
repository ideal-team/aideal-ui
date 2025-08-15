import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const css=readFileSync('packages/ui/dist/style.css','utf8')
assert.ok(css.includes('var(--ad-button-bg,'))
assert.ok(css.includes('focus-visible'))
assert.ok(!css.includes('!important'))
console.log('构建后打开 apps/trial/host.html 观察三项计算样式')
