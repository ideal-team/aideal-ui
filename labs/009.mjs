import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const req=createRequire(import.meta.url)
const esm=await import('@aideal/ui')
const cjs=req('@aideal/ui')
assert.ok(req.resolve('@aideal/ui').endsWith('.cjs'))
assert.deepEqual(Object.keys(esm).sort(),Object.keys(cjs).sort())
for(const api of [esm,cjs])assert.match(render(h(api.Button,null,'预览')),/type="button"/)
