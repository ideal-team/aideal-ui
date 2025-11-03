import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Layout,Container,Grid,Row,Col,columnSpan} from '@aideal/ui'
assert.equal(Grid.Row,Row)
assert.equal(Grid.Col,Col)
const sample = {span:24,md:8,lg:6}
assert.deepEqual([767,768,1023,1024].map(w=>columnSpan(sample,w)),[24,8,8,6])
assert.equal(columnSpan({md:8},1200),8)
assert.throws(()=>columnSpan({span:0},600),/跨度/)
const view = render(h(Layout,null,
  h(Layout.Header,null,'订单后台'),
  h(Layout,{hasSider:true},h(Layout.Sider,{label:'筛选条件'},'配送地区'),
    h(Layout.Content,null,h(Container,{width:960},h(Grid.Row,{gutter:[8,16]},
      h(Grid.Col,{span:24,md:8},'原因'),h(Grid.Col,{span:24,md:16},'说明'))))),
  h(Layout.Footer,null,'人民币元')))
assert.match(view,/<header>订单后台.*<aside aria-label="筛选条件".*<main.*<footer>人民币元/)
assert.match(view,/max-inline-size:960px/)
assert.match(view,/row-gap:16px/)
assert.equal(view.match(/grid-column:span 24/g).length,2)
assert.match(render(h(Layout.Content,{as:'section'},'局部')),/^<section/)
assert.throws(()=>render(h(Row,{gutter:-1},'错例')),/间距/)
