import {entries} from './search.mjs'
import {variantReader} from './variants.mjs'
import {manifest} from './reader.mjs'
import {verified,asSource} from './examples.mjs'
export function buildContext(){
  const read=variantReader(), good=verified(), files=new Map()
  const v=manifest.version
  const index=['# '+manifest.name+' '+v,'']
  for(const {name,description} of entries){
    const path=name+'.json'
    const samples=good.filter(x=>x.name===name).map(x=>x.id+'.tsx')
    const variants=read(name)
    if(!variants.length) throw Error('缺签名 '+name)
    files.set(path,JSON.stringify({name,version:v,entry:manifest.types,variants,samples},null,2))
    index.push('- ['+name+'](./'+path+') '+description)
  }
  for(const x of good) files.set(x.id+'.tsx',asSource(x)+'\n')
  files.set('llms.txt',index.join('\n')+'\n')
  return files
}
