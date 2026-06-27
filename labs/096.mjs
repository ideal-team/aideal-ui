import assert from 'node:assert/strict'
import {choose} from '../tools/intent.mjs'
const cases=[
  ['收货点可填陌生商号','AutoComplete'],
  ['领券地点限定名单','Select'],
  ['沿目录找出货网点','Cascader'],
  ['选门店',null],['保存编号又允许新增',null]
]
const tally={pick:[0,0],ask:[0,0]}
for(const [text,answer] of cases){
  const result=choose(text)
  const bucket=answer?tally.pick:tally.ask
  bucket[1]++
  if(answer?answer===result.name:!!result.ask) bucket[0]++
}
assert.deepEqual(tally,{pick:[3,3],ask:[2,2]})
console.log(tally)
