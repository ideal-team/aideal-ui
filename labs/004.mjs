import assert from 'node:assert/strict'
import {boundary} from '../tools/boundary.mjs'
import {existsSync} from 'node:fs'
boundary(existsSync('packages/ui/src/index.ts')?'packages/ui/src/index.ts':'src/Button.tsx')
assert.throws(()=>boundary('Entry.ts',p=>p.endsWith('Entry.ts')?"import './format.js'":"import 'node:fs'"),/Entry.ts → format.ts → node:fs/)
