import assert from 'node:assert/strict'
import {searchTools} from '../tools/search-tools.mjs'
import {call,version} from '../tools/rpc-tools.mjs'
const ask=(name,args={})=>JSON.parse(call(searchTools,name,{version,...args}).content[0].text)
assert.ok(ask('catalog').entries.length)
assert.ok(ask('search',{query:'选门店'}).ask)
const [pick]=ask('search',{query:'门店限定名单'}).hits
assert.equal(pick.name,'Select')
const api=ask('api',{name:pick.name})
assert.equal(api.variants.length,2)
assert.ok(api.variants.some(x=>x.fields.value.type==='string'))
for(const v of ask('api',{name:'Input'}).variants) assert.ok(Object.keys(v.fields).length<=16)
