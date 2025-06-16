import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Button} from '../.build/src/Button.js'
for(const [label, props,expected,blocked] of [
  ['preview',{},'button',false],
  ['confirm',{htmlType:'submit'},'submit',false],
  ['blocked',{htmlType:'submit',disabled:true},'submit',true]
]){
  const output=render(h(Button,props,label))
  assert.match(output,new RegExp('type="'+expected+'"'))
  assert.equal(output.includes('disabled=""'),blocked)
  console.log(label, output)
}
