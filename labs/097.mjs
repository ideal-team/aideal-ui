import assert from 'node:assert/strict'
import {search,entries} from '../tools/search.mjs'
import {variantReader} from '../tools/variants.mjs'
const [first]=search(' Input.TextArea ','0.1.0')
assert.equal(first.name,'Input.TextArea')
assert.ok(variantReader()(first.name).length)
assert.deepEqual(search('Input.Price','0.1.0'),[])
assert.equal(search('MemoBox','0.1.0')[0].via,'expired')
assert.equal(search('MemoBox','0.0.9')[0].via,'alias')
assert.deepEqual(search('输入','0.1.0'),search('输入','0.1.0',[...entries].reverse()))
