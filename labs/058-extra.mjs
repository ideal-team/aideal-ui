import assert from 'node:assert/strict'
import {Form,FormItem,FormList,useForm} from '@aideal/ui'
assert.equal(Form.List,FormList)
assert.equal(Form.Item,FormItem)
assert.equal(Form.useForm,useForm)
