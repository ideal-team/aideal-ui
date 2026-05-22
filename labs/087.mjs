import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Button } from '@aideal/ui'
import { nextVersion } from '../tools/version-policy.mjs'
const candidate = props => h(Button, {htmlType:'submit', ...props})
const type = (C,props) => render(h(C, props, '预览订单')).match(/\stype="([^"]+)"/)[1]
assert.equal(type(Button,{}),'button')
assert.equal(type(candidate,{}),'submit')
for (const C of [Button,candidate]) assert.equal(type(C,{htmlType:'button'}),'button')
assert.equal(nextVersion('0.1.0',['breaking']),'0.2.0')
assert.equal(nextVersion('1.7.0',['feature','breaking']),'2.0.0')
assert.equal(nextVersion('1.7.0',['fix']),'1.7.1')
assert.equal(nextVersion('1.7.0',[]),'1.7.0')
