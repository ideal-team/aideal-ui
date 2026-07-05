import ts from 'typescript'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {manifest,declarations} from './reader.mjs'
import {variantReader} from './variants.mjs'

export function allComponents(){
  const env=declarations()
  const {checker,file,lookup}=env
  const read=variantReader(env)
  function callable(symbol){
    if(!/^[A-Z]/.test(symbol.name))return false
    const target=(symbol.flags&ts.SymbolFlags.Alias)?checker.getAliasedSymbol(symbol):symbol
    if(!(target.flags&ts.SymbolFlags.Value))return false
    const type=checker.getTypeOfSymbolAtLocation(target,file)
    return type.getCallSignatures().length>0 || type.getConstructSignatures().length>0
  }
  const names=checker.getExportsOfModule(checker.getSymbolAtLocation(file))
    .filter(callable).map(s=>s.name).sort()
  const components=names.map(name=>{
    const type=lookup(name)
    const members=type.getProperties().filter(callable)
      .map(x=>name+'.'+x.name).sort().map(path=>({name:path,variants:read(path)}))
    return {name,variants:read(name),members}
  })
  return {package:manifest.name,version:manifest.version,components}
}
export function writeComponents(){
  const data=allComponents()
  const dir='artifacts/ai/'+data.version
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/components.json',JSON.stringify(data,null,2)+'\n')
  return data
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log('已提取组件',writeComponents().components.length)
