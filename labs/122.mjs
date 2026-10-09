import assert from 'node:assert/strict'
import {togglePage} from '@aideal/ui'
import {buildSync} from 'esbuild'
import {pathToFileURL} from 'node:url'
const url='artifacts/query.mjs'
buildSync({entryPoints:['examples/orders/orders.ts'],bundle:true,platform:'node',format:'esm',external:['@aideal/ui'],outfile:url})
const {restore,query,orders}=await import(pathToFileURL(url))
let ids=togglePage(new Set(),[query('',false,1).rows[0]],true)
ids=togglePage(ids,[query('',false,2).rows[0]],true)
assert.equal(orders.length,10000)
assert.equal(query('A17',true,32).page,1)
assert.deepEqual([...ids],['A17','B04'])
assert.equal(orders.filter(r=>ids.has(r.id)).reduce((n,r)=>n+r.cents,0),21000)
assert.deepEqual(restore('?pick=A17&pick=B04&pick=bad'),ids)
assert.deepEqual(togglePage(ids,query('A17',true,1).rows,false),new Set(['B04']))
