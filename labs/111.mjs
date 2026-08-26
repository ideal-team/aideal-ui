import assert from 'node:assert/strict'
import {shouldSend,submitDraft} from '@aideal/ui'
for(const [shift,repeat,local,native,code] of [[true,false,false,false,13],[false,true,false,false,13],
  [false,false,true,false,13],[false,false,false,true,13],[false,false,false,false,229]])
  assert.equal(shouldSend('Enter',shift,repeat,local,native,code),false)
assert.equal(shouldSend('Enter',false,false,false,false,13),true)
const log=[]
const props={value:' 进度\nA17 ',onChange:x=>log.push(['change',x]),onSend:x=>{log.push(['send',x])}}
assert.equal(submitDraft({...props,onSend:()=>false}),false)
assert.equal(submitDraft({...props,value:'   '}),false)
assert.deepEqual(log,[])
assert.equal(submitDraft(props),true)
assert.deepEqual(log,[['send','进度\nA17'],['change','']])
