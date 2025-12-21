import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Card,Statistic,List,Collapse,togglePanelKeys} from '@aideal/ui'
const stat = h(Statistic,{title:'退款金额',value:0,precision:2,prefix:'￥'})
const html = render(h('div',null,h(Card,{title:'A17'},stat),h(Card,{title:'B04',loading:true},'旧正文')))
assert.equal(new Set([...html.matchAll(/aria-labelledby="([^"]+)"/g)].map(m=>m[1])).size,2)
assert.match(html,/￥0\.00/)
assert.doesNotMatch(html,/旧正文/)
assert.match(render(h(Statistic,{title:'编号',value:9007199254740993n})),/9,007,199,254,740,993/)
assert.throws(()=>render(h(Statistic,{title:'数量',value:NaN})),/统计值/)
const list = dataSource=>render(h(List,{dataSource,rowKey:x=>x,renderItem:x=>String(x),emptyText:'没有可退商品'}))
assert.equal(list([2,1]),'<ul><li>2</li><li>1</li></ul>')
assert.throws(()=>list([1,'1']),/列表键重复/)
assert.match(list([]),/没有可退商品/)
assert.deepEqual(togglePanelKeys(['a'],'b',true),['b'])
assert.deepEqual(togglePanelKeys(['a'],'b',false),['a','b'])
assert.deepEqual(togglePanelKeys(['a'],'a',true),[])
const items = [{key:'a',label:'原因',children:'保留草稿'},{key:'b',label:'物流',children:'已签收'}]
const show = destroyOnHidden=>render(h(Collapse,{items,activeKey:'b',destroyOnHidden}))
assert.match(show(false),/hidden="".*保留草稿/)
assert.doesNotMatch(show(true),/保留草稿/)
for(const [,id] of show(true).matchAll(/aria-controls="([^"]+)"/g)) assert.ok(show(true).includes('id="'+id+'"'))
