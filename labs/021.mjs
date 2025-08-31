import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {verifyKeys} from '../packages/tokens/public.mjs'
const map=createRequire(import.meta.url)('@aideal/ui/tokens.json')
assert.equal(map.accent.css,'--ad-accent')
const {accent,...removed}=map
for(const source of ['docs','ai'])assert.throws(()=>verifyKeys(removed,source,['accent']),new RegExp(source+'.*accent'))
