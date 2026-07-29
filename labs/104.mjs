import assert from 'node:assert/strict'
import {checkFields} from '../tools/validate.mjs'
import {checkSources} from '../tools/examples.mjs'
import {sample} from '../tools/sample-tools.mjs'
const validate=field=>checkFields({name:'Modal',fields:field+',title,onClose,children'})
const wrong=validate('visible')
assert.deepEqual(wrong.near[0].unknown,['visible'])
assert.deepEqual(wrong.near[0].missing,['open'])
assert.match(wrong.hint,/modal-open/)
assert.equal(validate('open').ok,true)
const good=sample('modal-open').source
const [a,b,c]=checkSources([good.replace(' open ',' visible '),good,good.replace(' open ',' open="yes" ')])
assert.ok(a.some(x=>x.message.includes('visible')))
assert.deepEqual(b,[])
assert.ok(c.length)
