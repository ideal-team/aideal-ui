import assert from 'node:assert/strict'
import {widthBatch} from '@aideal/ui'
const tasks = new Map(), widths = []
let key = 0
const batch = widthBatch({
  requestAnimationFrame(fn) { tasks.set(key,fn); return key++ },
  cancelAnimationFrame(id) { tasks.delete(id) }
}, width => widths.push(width))
function tick(){const jobs = [...tasks.values()]; tasks.clear(); jobs.forEach(fn=>fn())}
;[320,318,316].forEach(batch.push)
assert.equal(tasks.size,1)
tick()
batch.push(316)
tick()
batch.push(0)
tick()
batch.push(800)
batch.stop()
assert.equal(tasks.size,0)
tick()
assert.deepEqual(widths,[316,0])

await import('./026-extra.mjs')
