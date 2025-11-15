import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Checkbox,CheckboxGroup,Radio,RadioGroup,changeChoice} from '@aideal/ui'
assert.equal(Checkbox.Group,CheckboxGroup)
assert.equal(Radio.Group,RadioGroup)
const fixed = {value:'A',label:'转接头',disabled:true}, free = {value:'K',label:'键盘'}
const state = ['A']
assert.deepEqual(changeChoice(state,fixed,false),['A'])
assert.deepEqual(changeChoice(state,free,true),['A','K'])
assert.deepEqual(state,['A'])
const markup = render(h(Checkbox.Group,{name:'goods',label:'申请退款',options:[free,fixed],
  selectAllLabel:'全选可退商品',value:state,onChange(){}}))
assert.equal(markup.match(/name="goods"/g).length,2)
assert.match(markup,/全选可退商品/)
assert.match(markup,/disabled="".*转接头/)
const radio = render(h(Radio,{name:'refundPath',value:'card',defaultChecked:true},'原卡'))
assert.match(radio,/type="radio"/)
assert.match(radio,/checked=""/)
assert.match(radio,/原卡/)
assert.throws(()=>render(h(CheckboxGroup,{label:'重复',options:[free,free],value:[],onChange(){}})),/重复/)
