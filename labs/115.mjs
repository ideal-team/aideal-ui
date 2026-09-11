import assert from 'node:assert/strict'
import {createSSEData} from '@aideal/ui'
const bytes=new TextEncoder().encode(': ping\r\ndata: 退款🚚\r\ndata:   缩进\r\n\r\ndata: 好\n\ndata: 未完成')
function collect(chunks){
  const stream=createSSEData()
  return [...chunks.flatMap(x=>stream.push(x)),...stream.finish()]
}
const expected=['退款🚚\n  缩进','好']
assert.deepEqual(collect([bytes]),expected)
for(let i=0;i<=bytes.length;i++)
  assert.deepEqual(collect([bytes.slice(0,i),bytes.slice(i)]),expected)
assert.deepEqual(collect(Array.from(bytes,x=>Uint8Array.of(x))),expected)
assert.throws(()=>collect([Uint8Array.of(0xe9)]))
assert.throws(()=>createSSEData(2).push(bytes),/超长/)
