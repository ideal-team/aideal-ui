import assert from 'node:assert/strict'
import {tokens,resolveTokens} from '../packages/tokens/source.mjs'
const theme=resolveTokens({...tokens,accent:'$green'})
assert.equal(theme.buttonBg,tokens.green)
assert.equal(theme.blue,tokens.blue)
assert.throws(()=>resolveTokens({...tokens,accent:'$buttonBg'}),/accent → buttonBg → accent/)
assert.throws(()=>resolveTokens({...tokens,accent:'$typo'}),/typo/)
