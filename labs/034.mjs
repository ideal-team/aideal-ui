import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Button,createActionGate,showAfterDelay} from '@aideal/ui'
const gate = createActionGate()
let calls = 0, release
const action = ()=>{calls++;return new Promise(done=>{release=done})}
const submit = ()=>gate.run(action)
const click = submit()
const enter = submit()
assert.equal(await enter,false)
assert.equal(calls,1)
assert.equal(gate.busy,true)
release()
assert.equal(await click,true)
await assert.rejects(gate.run(async()=>{throw Error('断网')}),/断网/)
assert.equal(await gate.run(async()=>{}),true)
let shown = 0
const jobs = new Set()
const schedule = fn=>{jobs.add(fn); return ()=>jobs.delete(fn)}
const done = showAfterDelay(()=>shown++,180,schedule)
done()
jobs.forEach(fn=>fn())
assert.equal(shown,0)
showAfterDelay(()=>shown++,180,schedule)
jobs.forEach(fn=>fn())
assert.equal(shown,1)
const markup = render(h(Button,{loading:true,variant:'primary'},'确认'))
assert.match(markup,/^<button type="button" class="ad-button"/)
assert.match(markup,/disabled="" aria-busy="true"/)
assert.doesNotMatch(markup,/⏳/)
