import {Button} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
export const html=render(h(Button,null,'预览订单'))
console.log(html)
