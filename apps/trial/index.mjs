import {Button} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
export const html=render(h('form',null,h(Button,{htmlType:'submit'},'确认下单')))
console.log(html)
