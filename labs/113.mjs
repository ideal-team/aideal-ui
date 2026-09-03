import assert from 'node:assert/strict'
import {suggestionAction,submitDraft} from '@aideal/ui'
let open=true,value='/',sent=[]
for(const expected of ['choose','send']){
  const a=suggestionAction('Enter',open,false)
  assert.equal(a,expected)
  if(a==='choose'){value='查询订单';open=false;assert.equal(sent.length,0)}
  else submitDraft({value,onChange:x=>{value=x},onSend:x=>{sent.push(x)}})
}
assert.deepEqual(sent,['查询订单'])
assert.equal(suggestionAction('Enter',true,true),'edit')
assert.equal(suggestionAction('Escape',true,false),'close')
assert.equal(suggestionAction('ArrowDown',true,false),'move')
