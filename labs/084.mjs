import assert from 'node:assert/strict'
import { lifetimes } from '../quality/lifetime.mjs'
import { createFormStore } from '@aideal/ui'
for (const leak of [false, true]) {
  const log = lifetimes(), doc = new EventTarget(), store = createFormStore({})
  let extra = 0, parked, observers = 0
  for (let i = 1; i <= 100; i++) {
    const found = () => ++extra
    doc.addEventListener('pointerdown', found)
    const off = log.retain('listener', () => doc.removeEventListener('pointerdown', found))
    const timer = setTimeout(found, 1000)
    const cancel = log.retain('timer', () => clearTimeout(timer))
    const unsubscribe = log.retain('store', store.subscribe('name', found))
    observers++
    const observer = { disconnect() { observers-- } }
    const stop = log.retain('observer', () => observer.disconnect())
    if (leak && i === 37) parked = off
    else off()
    cancel(); cancel(); unsubscribe(); stop()
    doc.dispatchEvent(new Event('pointerdown'))
    store.write('name', String(i))
  }
  assert.deepEqual(log.counts(), { listener: Number(leak), timer: 0, store: 0, observer: 0 })
  assert.equal(observers, 0)
  assert.equal(extra, leak ? 64 : 0)
  parked?.()
  assert.equal(log.counts().listener, 0)
}
