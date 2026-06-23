import assert from 'node:assert/strict'
import {verified,examples,checkSources,asSource} from '../tools/examples.mjs'
const good=verified()
assert.equal(good.length,examples.length-1)
assert.ok(!good.some(x=>x.reject))
const [errors]=checkSources([asSource(examples[1]).replace('@aideal/ui','@aideal/missing')])
assert.ok(errors.some(x=>x.code===2307))
