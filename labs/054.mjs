import assert from 'node:assert/strict'
import { createFormStore } from '@aideal/ui'
const store = createFormStore({ name: '张', zip: '01234' })
const old = store.snapshot()
let names = 0, zips = 0
const off = store.subscribe('name', () => ++names)
store.subscribe('zip', () => ++zips)
store.write('name', '张三')
store.write('name', '张三')
assert.deepEqual([old.name, store.read('name'), names, zips], ['张', '张三', 1, 0])
off()
store.write('name', '李四')
assert.equal(names, 1)
assert.throws(() => { old.name = '王' }, TypeError)
