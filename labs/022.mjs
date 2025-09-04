import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { visibleValue, useControllableState } from '@aideal/ui'
assert.equal(visibleValue(0, 8), 0)
assert.equal(visibleValue('', '旧备注'), '')
assert.equal(visibleValue(false, true), false)
assert.equal(visibleValue(null, 8), null)
assert.equal(visibleValue(undefined, 8), 8)
function Discount({approved}) {
  const [current] = useControllableState(approved, 0)
  return h('output', null, current)
}
assert.equal(render(h(Discount,{approved:8})), '<output>8</output>')
assert.equal(render(h(Discount,{approved:0})), '<output>0</output>')
