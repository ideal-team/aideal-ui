import assert from 'node:assert/strict'
import {replyGate} from '@aideal/ui'
import {readFileSync} from 'node:fs'
import {replay,gateway,consume} from '../tools/model-gateway.mjs'
const record=JSON.parse(readFileSync('evals/preview-record.json','utf8'))
let last
const gate=replyGate('A',r=>{last=r})
await consume(replay(record),gate.begin('1'))
assert.equal(last.state,'done')
assert.match(last.text,/普通按钮/)
await consume(replay(record.slice(0,-1)),gate.begin('2'))
assert.equal(last.state,'error')
assert.match(last.error,/结束事件/)
const settings={url:'https://gateway.invalid/ask',token:'fixture-only',question:'测试'}
for(const ok of [true,false]){
  const task=gate.begin(ok?'3':'4')
  const request=async(_url,init)=>{
    assert.equal(init.headers.Authorization,'Bearer fixture-only')
    return {ok,status:ok?200:503,headers:new Headers({'Content-Type':'text/event-stream'}),body:replay(record)}
  }
  await consume(gateway({...settings,request,signal:task.signal}),task)
  assert.equal(last.state,ok?'done':'error')
}
