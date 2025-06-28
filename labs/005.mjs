import assert from 'node:assert/strict'
import {html as docs} from '../apps/docs/index.mjs'
import {html as trial} from '../apps/trial/index.mjs'
assert.match(docs,/type="button"/)
assert.match(trial,/type="submit"/)
