import assert from 'node:assert/strict'
import {focusLayers} from '@aideal/ui'
let press
const doc = {
  addEventListener(_,fn){press = fn},
  removeEventListener(){press = undefined}
}
function button(){return {ownerDocument:doc,isConnected:true,matches:()=>false,focus(){doc.activeElement=this}}}
const first = button(), second = button(), backup = button()
const enter = focusLayers(doc)
const outer = enter({trigger:first,fallback:()=>backup,close:()=>outer()})
const inner = enter({trigger:second,fallback:()=>backup,close:()=>inner()})
const escape = {key:'Escape',preventDefault(){}}
press({...escape,isComposing:true})
assert.equal(doc.activeElement,undefined)
press(escape)
assert.equal(doc.activeElement,second)
first.isConnected = false
press(escape)
assert.equal(doc.activeElement,backup)
assert.equal(press,undefined)
