import assert from 'node:assert/strict'
import { createUploadQueue } from '@aideal/ui'
const calls = []
let running = 0, peak = 0
const queue = createUploadQueue(2, async (file, signal) => {
  peak = Math.max(peak, ++running)
  try { return await new Promise((resolve, reject) => calls.push({ signal, resolve, reject })) }
  finally { running-- }
})
const tick = () => new Promise(resolve => setImmediate(resolve))
for (const id of ['a', 'b', 'c']) queue.add(id, new File([id], 'image.png'))
assert.equal(queue.read('c').state, 'queued')
queue.remove('a')
assert.equal(calls[0].signal.aborted, true)
calls[0].resolve('late')
await tick()
assert.equal(queue.read('a'), undefined)
assert.equal(queue.read('c').state, 'sending')
calls[1].reject(Error('断开'))
calls[2].resolve('url-c')
await tick()
assert.equal(queue.read('b').state, 'error')
queue.retry('b')
calls[3].resolve('url-b')
await tick()
assert.equal(peak, 2)
assert.equal(queue.read('b').url, 'url-b')
queue.clear()
assert.equal(queue.read('c'), undefined)

await import('./074-extra.mjs')
