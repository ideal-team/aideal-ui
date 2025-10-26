import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {Button} from '@aideal/ui'
const link = render(h(Button,{href:'/help'},'指南'))
assert.match(link,/^<a .*href="\/help"/)
assert.doesNotMatch(link,/ type=/)
const blocked = render(h(Button,{href:'/help',disabled:true},'指南'))
assert.doesNotMatch(blocked,/href=/)
assert.match(blocked,/aria-disabled="true"/)
assert.match(blocked,/role="link"/)
assert.match(render(h(Button,{href:''},'刷新')),/^<a /)
assert.match(render(h(Button,{htmlType:'submit'},'确认')),/^<button type="submit"/)
