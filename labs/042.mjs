import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {adjustLimits,commitDraft,snapMark,Slider,Rate} from '@aideal/ui'
assert.deepEqual(adjustLimits([20,50],0,99,100),[50,50])
assert.deepEqual(adjustLimits([50,50],1,25,100),[50,50])
assert.deepEqual(adjustLimits([50,50],1,55,100),[50,55])
const ref = {current:[15,50]}, sent = []
commitDraft(ref,x=>sent.push(x))
commitDraft(ref,x=>sent.push(x))
assert.deepEqual(sent,[[15,50]])
assert.equal(snapMark(3.37,5,.5),3.5)
assert.equal(render(h(Slider,{label:'金额',value:[50,50],max:100,onCommit(){}})).match(/type="range"/g).length,2)
assert.match(render(h(Rate,{value:3.5,label:'评分',onChange(){}})),/step="0.5"/)
