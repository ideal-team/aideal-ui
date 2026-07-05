import {mkdirSync,writeFileSync} from 'node:fs'
import {buildContext} from './context.mjs'
import {manifest} from './reader.mjs'
const dir='artifacts/ai/'+manifest.version
const files=buildContext()
mkdirSync(dir,{recursive:true})
for(const [name,text] of files) writeFileSync(dir+'/'+name,text)
console.log(dir,[...files.keys()])
