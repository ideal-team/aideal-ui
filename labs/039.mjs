import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {InputNumber,formatCents,parseCents} from '@aideal/ui'
for(const raw of ['-','1.','1.234','12元','1e3','99999999999999999']) assert.equal(parseCents(raw),undefined)
assert.equal(parseCents(''),null)
assert.equal(parseCents('0'),0)
assert.equal(parseCents('-1.20'),-120)
assert.equal(parseCents('0.29'),29)
for(const n of [null,0,1,-1,120,Number.MAX_SAFE_INTEGER]) assert.equal(parseCents(formatCents(n)),n)
assert.match(render(h(InputNumber,{label:'调整金额',value:120,onChange(){}})),/value="1.20"/)
