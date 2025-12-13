import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {routeState,Menu,Breadcrumb,Steps} from '@aideal/ui'
const routes = [{path:'/orders',label:'订单'},{path:'/orders/A17/refund',label:'退款'}]
const steps = [{id:'edit',label:'填单'},{id:'review',label:'复核'}]
const history = ['edit','review','edit','done'].map(q=>routeState('/orders/A17/refund?step='+q,routes,steps))
assert.deepEqual(history.map(s=>s.step),['edit','review','edit','edit'])
assert.equal(routeState('/orders-old',routes,steps).current,undefined)
const {current,crumbs,step} = history[1]
assert.match(render(h(Menu,{routes,current})),/aria-current="page">退款/)
assert.match(render(h(Breadcrumb,{items:crumbs})),/aria-current="page">退款/)
assert.match(render(h(Steps,{items:steps,current:step})),/aria-current="step">复核/)
