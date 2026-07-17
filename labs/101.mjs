import assert from 'node:assert/strict'
import {call,info,version} from '../tools/rpc-tools.mjs'
const about=args=>call([info],'about',args)
assert.throws(()=>about({}),/参数/)
assert.throws(()=>about({version,path:'docs'}),/参数/)
assert.equal(about({version:'0.0.9'}).isError,true)
const response=about({version})
assert.equal(response.isError,false)
assert.equal(JSON.parse(response.content[0].text).name,'@aideal/ui')
