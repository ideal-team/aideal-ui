import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Button,ConfigProvider} from '@aideal/ui'
for(const [local,count] of [[false,1],[undefined,2],[true,2]]){
  const html=render(h(ConfigProvider,{disabled:true},h(Button,null,'确认'),
    h(ConfigProvider,{disabled:local},h(Button,null,'预览'))))
  assert.equal((html.match(/disabled=""/g)??[]).length,count)
}
