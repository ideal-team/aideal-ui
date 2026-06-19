import assert from 'node:assert/strict'
import {variantReader} from '../tools/variants.mjs'
const read=variantReader()
const modes=read('Select')
assert.ok(modes.some(p=>p.multiple?.type==='true' && /\[\]/.test(p.value.type)))
assert.ok(modes.some(p=>p.multiple?.optional && p.value.type==='string'))
const link=read('Button').find(p=>p.href && !p.href.optional)
assert.ok(link && !link.htmlType?.type.includes('submit'))
assert.ok(read('Form.Item')[0].name)
assert.throws(()=>read('Form.Unknown'),/未知成员/)
console.log(Object.keys(read('Form')[0]),Object.keys(read('Form.Item')[0]))
