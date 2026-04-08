import assert from 'node:assert/strict'
import { attachmentIndex, loadMoreOnce } from '@aideal/ui'
const old = { day: '06-01', files: ['p', 'q'] }
const first = attachmentIndex([old])
const next = attachmentIndex([{ day: '06-02', files: ['new'] }, old])
assert.equal(first.byFile.get('q'), 2)
assert.equal(next.byFile.get('q'), 4)
assert.equal(next.rows[next.byFile.get('q')].id, 'q')
assert.equal(next.byFile.get('unknown'), undefined)
let requests = 0
const load = loadMoreOnce(async () => ++requests)
assert.deepEqual(await Promise.all([load('next'), load('next')]), [1, 1])
assert.equal(requests, 1)

await import('./076-extra.mjs')
