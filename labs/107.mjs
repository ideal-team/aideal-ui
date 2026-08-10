import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {queryWithFallback} from '../tools/client-policy.mjs'
const version='0.1.0'
const input=[
  {id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'lesson',version:'1'}}},
  {method:'notifications/initialized'},
  {id:2,method:'tools/list'},
  {id:3,method:'tools/call',params:{name:'about',arguments:{version}}}
].map(x=>JSON.stringify({jsonrpc:'2.0',...x})).join('\n')+'\n'
const proc=spawnSync(process.execPath,['tools/mcp.mjs'],{input,encoding:'utf8',timeout:20000,maxBuffer:65536})
assert.equal(proc.status,0,proc.stderr)
const replies=proc.stdout.trim().split('\n').map(x=>JSON.parse(x))
assert.deepEqual(replies.map(x=>x.id),[1,2,3])
assert.equal(replies[1].result.tools.length,6)
assert.equal(JSON.parse(replies[2].result.content[0].text).version,version)
let attempts=0
const slow=signal=>new Promise(resolve=>{
  attempts++
  signal.addEventListener('abort',()=>resolve(null),{once:true})
})
const cache={version,hits:['Input']}
assert.equal((await queryWithFallback(slow,version,{...cache,version:'old'},5)).via,'ask')
assert.equal(attempts,2)
for(const hits of [[],['x'.repeat(5000)]]){
  let count=0
  const x=await queryWithFallback(async()=>{count++;return {version,hits}},version,cache)
  assert.equal(x.via,'cache')
  assert.equal(count,1)
}
