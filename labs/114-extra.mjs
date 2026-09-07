import assert from 'node:assert/strict'
import {Conversations} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const a={key:'A17',label:'甲'},b={key:'B04',label:'乙',disabled:true}
const show=items=>render(h(Conversations,{items,activeKey:a.key}))
for(const list of [[a,b],[b,a]]){
  const html=show(list)
  assert.match(html,/aria-current="true"><bdi>甲/)
  assert.match(html,/disabled=""><bdi>乙/)
}
assert.match(show([b]),/当前会话已不可用/)
assert.throws(()=>show([a,a]),/唯一/)
