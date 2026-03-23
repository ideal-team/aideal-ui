import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { DatePicker, RangePicker, TimePicker, clockValue } from '@aideal/ui'
const props = { label: '取件日', value: null, onChange() {} }
assert.match(render(h(DatePicker, props)), /type="date".*value=""/)
assert.throws(() => render(h(DatePicker, { ...props, value: '2025-02-29' })), /不存在/)
assert.equal(DatePicker.RangePicker, RangePicker)
assert.match(render(h(RangePicker, { ...props, value: ['2025-06-08', '2025-06-05'] })), /结束日不能早于/)
assert.match(render(h(TimePicker, { ...props, value: '09:30:05', showSecond: true })), /step="1"/)
assert.equal(clockValue('00:00'), '00:00')
assert.equal(clockValue('23:59'), '23:59')
assert.throws(() => clockValue('24:00'), /无效/)
