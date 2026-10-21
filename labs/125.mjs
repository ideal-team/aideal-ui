import assert from 'node:assert/strict'
import {consumer} from '../tools/consumer.mjs'
import {cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const temporary=mkdtempSync(join(tmpdir(),'ad-candidate-'))
const docs=new Map([['0.1.0','/0.1.0/Button'],['0.1.1','/0.1.1/Button']])
function inspect(folder){
  return consumer(({node,pack})=>{
    const html=node('--input-type=module','-e',`
      import {Button} from '@aideal/ui'
      import {createElement as h} from 'react'
      import {renderToStaticMarkup as render} from 'react-dom/server'
      console.log(render(h('form',null,h(Button,null,'预览'),h(Button,{htmlType:'submit'},'确认'))))
    `)
    const result={version:pack.version,docs:docs.get(pack.version),integrity:pack.integrity,
      types:[...html.matchAll(/<button type="([^"]+)"/g)].map(m=>m[1])}
    console.log(result)
    return result
  },folder)
}
try{
  const stable=inspect()
  assert.deepEqual(stable.types,['button','submit'])
  cpSync('packages/ui/dist',join(temporary,'dist'),{recursive:true})
  const manifest=JSON.parse(readFileSync('packages/ui/package.json','utf8'))
  const candidate=join(temporary,'dist/Button.js')
  const source=readFileSync(candidate,'utf8')
  const wrong=source.replace(/htmlType\s*=\s*['"]button['"]/,"htmlType = 'submit'")
  assert.notEqual(wrong,source)
  writeFileSync(candidate,wrong)
  writeFileSync(join(temporary,'package.json'),JSON.stringify({...manifest,version:'0.1.1'}))
  const next=inspect(temporary)
  assert.deepEqual(next.types,['submit','submit'])
  assert.notEqual(stable.docs,next.docs)
  assert.notEqual(stable.integrity,next.integrity)
  assert.deepEqual(inspect(),stable)
}finally{rmSync(temporary,{recursive:true,force:true})}
