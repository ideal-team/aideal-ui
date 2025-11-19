import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Switch,switchDisplay,createLatest} from '@aideal/ui'
assert.equal(switchDisplay(true,false,true),false)
assert.equal(switchDisplay(true,false,false),true)
assert.equal(switchDisplay(true,undefined,true),true)
const tasks = createLatest(), log = []
let resolveFirst
const old = tasks.run(()=>new Promise(done=>{resolveFirst=done}),x=>log.push(x))
await tasks.run(async()=>false,x=>log.push(x))
resolveFirst(true)
await old
assert.deepEqual(log,[false])
let goal = true
await tasks.run(async()=>{throw Error()},()=>assert.fail(),()=>{goal=undefined})
assert.equal(switchDisplay(false,goal,true),false)
const html = render(h(Switch,{label:'退款通知',checked:false,disabled:true}))
assert.match(html,/role="switch"/)
assert.match(html,/aria-checked="false"/)
assert.match(html,/disabled=""/)
