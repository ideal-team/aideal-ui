import assert from 'node:assert/strict'
import {identify,promote} from '../tools/promote.mjs'
const store = {versions:new Map(), latest:'0.1.0'}
const bytes = Buffer.from('approved tarball'), version='0.2.0'
const id = identify(version,bytes)
const job = {version,bytes,previous:store.latest,passed:id,approved:id}
assert.throws(()=>promote(store,{...job,passed:''}),/检查/)
assert.equal(store.versions.size,0)
assert.throws(()=>promote(store,job,true),/断网/)
assert.equal(store.latest,'0.1.0')
assert.equal(promote(store,job),'promoted')
assert.equal(promote(store,job),'unchanged')
assert.equal(store.versions.size,1)
assert.throws(()=>promote(store,{...job,bytes:'changed'}),/批准/)
const other = identify(version,'changed')
assert.throws(()=>promote(store,{...job,bytes:'changed',passed:other,approved:other}),/版本冲突/)
store.latest='0.3.0'
assert.throws(()=>promote(store,job),/渠道/)
