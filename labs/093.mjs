import assert from 'node:assert/strict'
import {buttonCard} from '../tools/reader.mjs'
const card=buttonCard()
assert.ok(card.fields.includes('htmlType') && card.fields.includes('href'))
const cached=structuredClone(card)
cached.fields=cached.fields.filter(x=>x!=='htmlType')
assert.notDeepEqual(cached,card)
assert.deepEqual(buttonCard(),card)
console.log(JSON.stringify(card,null,2))
