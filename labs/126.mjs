import assert from 'node:assert/strict'
import {writeComponents} from '../tools/all-components.mjs'
import {consumer} from '../tools/consumer.mjs'
import {readFileSync} from 'node:fs'
const needed=JSON.parse(readFileSync('contracts/required.json','utf8'))
const {components}=writeComponents()
assert.equal(Object.keys(needed).length,106)
const typed=new Set(components.map(row=>row.name))
consumer(({node})=>{
  const report=JSON.parse(node('--input-type=module','-e',`
    import * as ui from '@aideal/ui'
    const entries=Object.entries(ui).filter(([k,v])=>/^[A-Z]/.test(k)&&typeof v==='function')
    console.log(JSON.stringify(Object.fromEntries(entries.map(([k,v])=>[k,Object.keys(v)]))))
  `))
  assert.deepEqual(new Set(Object.keys(report)),typed)
  for(const [name,members] of Object.entries(needed)){
    assert.ok(typed.has(name),name+' 缺少公开声明')
    for(const member of members)assert.ok(report[name].includes(member),name+'.'+member+' 缺失')
  }
  console.log('已核对 106 个原有组件入口，当前共有',typed.size,'个大写可调用导出')
})
