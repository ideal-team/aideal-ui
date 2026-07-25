import assert from 'node:assert/strict'
import {sampleTools,sample} from '../tools/sample-tools.mjs'
import {call,version} from '../tools/rpc-tools.mjs'
import {existsSync} from 'node:fs'
const old=new Map([['aideal-button-lab@0.0.1/save','<Button disabled>保存</Button>']])
assert.ok(old.get('aideal-button-lab@0.0.1/save'))
assert.ok(!old.has('aideal-button-lab@0.0.1/modal-open'))
const query=(v,id)=>call(sampleTools,'example',{version:v,id})
assert.ok(query('0.0.1','store-one').isError)
assert.ok(query(version,'unknown').isError)
const result=query(version,'store-one')
assert.match(result.content[0].text,/@aideal\/ui/)
for(const id of sample('missing').ids) assert.ok(existsSync(sample(id).repositoryFile))
