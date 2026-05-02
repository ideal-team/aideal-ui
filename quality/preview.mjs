import { createElement as h, useEffect, useId, useRef, useState } from 'react'
import { Button } from '@aideal/ui'

export function Preview({ prefix }) {
  const id = prefix + useId()
  const [count, setCount] = useState(0)
  const root = useRef(null)
  useEffect(() => { root.current.dataset.ready = 'yes' }, [])
  return h('section', { ref: root },
    h('p', null, prefix),
    h('label', { htmlFor: id }, '订单号'),
    h('input', { id, defaultValue: 'A17' }),
    h(Button, { onClick: () => setCount(n => n + 1) }, '预览订单'),
    h('output', null, '预览 ' + count + ' 次'))
}
