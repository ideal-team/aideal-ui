import assert from 'node:assert/strict'
import * as ui from '@aideal/ui'
import {writeComponents} from '../tools/all-components.mjs'
const data=writeComponents()
const actual=Object.keys(ui).filter(k=>/^[A-Z]/.test(k)&&typeof ui[k]==='function').sort()
assert.deepEqual(data.components.map(x=>x.name),actual)
const props=name=>data.components.find(x=>x.name===name)
assert.ok(props('Button').variants.length>=2)
assert.ok(props('Table').variants.some(x=>x.rowKey && x.rows))
assert.ok(props('Input').members.some(x=>x.name==='Input.TextArea'))
assert.ok(props('Form').members.some(x=>x.name==='Form.Item'))
assert.doesNotMatch(JSON.stringify(data),/\/Users\/|\/home\/|[A-Z]:\\\\/)
