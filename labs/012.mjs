import assert from 'node:assert/strict'
import {consumer} from '../tools/consumer.mjs'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
consumer(({node,dir,pack})=>{
  writeFileSync(join(dir,'accept.tsx'),`import {Button} from '@aideal/ui'
import {renderToStaticMarkup} from 'react-dom/server'
console.log(renderToStaticMarkup(<Button>预览</Button>))`)
  node('node_modules/typescript/bin/tsc','--strict','--jsx','react-jsx','--module','NodeNext','--target','ES2022','accept.tsx')
  assert.match(node('accept.js'),/type="button"/)
  assert.match(node('-p',"require.resolve('@aideal/ui/style.css')"),/style\.css/)
  console.log(pack.filename,pack.entryCount,'个文件，独立安装通过')
})
