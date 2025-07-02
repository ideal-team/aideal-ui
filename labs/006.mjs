import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const req=createRequire(import.meta.url)
assert.match(readFileSync(req.resolve('@aideal/ui/style.css'),'utf8'),/\.ad-button/)
await assert.rejects(import('@aideal/ui/dist/Button.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'})
