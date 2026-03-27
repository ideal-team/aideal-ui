import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Calendar, monthCells } from '@aideal/ui'
const feb = monthCells('2024-02-28')
assert.deepEqual(feb.slice(0, 4), [null, null, null, '2024-02-01'])
assert.equal(feb.at(-1), '2024-02-29')
assert.equal(monthCells('2025-02-01').at(-1), '2025-02-28')
const html = render(h(Calendar, { today: '2024-02-28', value: '2024-02-15', onChange() {} }))
assert.equal(html.match(/tabindex="0"/gi).length, 1)
assert.equal(html.match(/<button /g).length, 29)
assert.match(html, /aria-label="2024-02-28" aria-current="date" aria-pressed="false"/)
