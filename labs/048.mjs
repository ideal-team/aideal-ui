import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {anchorOffset,jumpToHeading,Anchor,Affix} from '@aideal/ui'
assert.equal(anchorOffset(180,100,2,422,64,900),436)
assert.equal(anchorOffset(180,150,2,472,64,900),436)
assert.equal(anchorOffset(0,100,2,110,64,900),0)
assert.equal(anchorOffset(0,100,2,800,64,540),540)
const events = []
const target = {getBoundingClientRect:()=>({top:422}),focus:opts=>events.push(opts.preventScroll)}
const root = {scrollTop:180,clientTop:2,scrollHeight:1300,clientHeight:400,
  getBoundingClientRect:()=>({top:100}),contains:n=>n===target,scrollTo:opts=>events.push(opts.top)}
assert.equal(jumpToHeading({root,target,inset:64}),true)
assert.deepEqual(events,[436,true])
assert.match(render(h(Affix,null,h(Anchor,{root:null,target:null,id:'refund'},'退款'))),/href="#refund"/)

await import('./048-extra.mjs')
