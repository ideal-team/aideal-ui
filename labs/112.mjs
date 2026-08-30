import assert from 'node:assert/strict'
import {createAttachmentDraft} from '@aideal/ui'
import {setImmediate as tick} from 'node:timers/promises'
let count=0,release
const draft=createAttachmentDraft('A','draft-1',async file=>{
  if(file.name==='b'&&++count===1) throw Error('断开')
  if(file.name==='c') return new Promise(resolve=>{release=resolve})
  return 'ref/'+file.name
})
const a=draft.add(new File(['1'],'a')),b=draft.add(new File(['2'],'b'))
assert.equal(draft.take('m','请看附件'),undefined)
await tick()
assert.equal(draft.read(b).state,'error')
draft.retry(b)
await tick()
const c=draft.add(new File(['3'],'c'))
draft.remove(c)
release('ref/c')
await tick()
assert.equal(draft.read(c),undefined)
assert.deepEqual(draft.take('m','请看附件').attachments.map(x=>x.id),[a,b])
assert.deepEqual(draft.take('next','进度').attachments,[])

await import('./112-extra.mjs')
