import assert from 'node:assert/strict'
import '../tools/workbench.mjs'
import {readFileSync} from 'node:fs'
const html=readFileSync('artifacts/orders.html','utf8')
assert.ok(html.includes('id="app"')&&html.includes('.ad-button'))
assert.ok(!html.includes('<script src='))
