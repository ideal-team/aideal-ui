import ts from 'typescript'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
export const manifest = JSON.parse(readFileSync('packages/ui/package.json','utf8'))
export function declarations(){
  const entry = resolve('packages/ui',manifest.types)
  const program = ts.createProgram([entry],{
    module:ts.ModuleKind.NodeNext, target:ts.ScriptTarget.ES2022,
    strict:true, skipLibCheck:true, types:['react']
  })
  const file=program.getSourceFile(entry)
  if(!file) throw Error('请先构建 UI')
  const checker=program.getTypeChecker()
  const symbols=checker.getExportsOfModule(checker.getSymbolAtLocation(file))
  function lookup(name){
    let symbol=symbols.find(s=>s.name===name)
    if(!symbol) throw Error('未知导出 '+name)
    if(symbol.flags & ts.SymbolFlags.Alias) symbol=checker.getAliasedSymbol(symbol)
    if(!(symbol.flags & ts.SymbolFlags.Value)) throw Error('仅类型 '+name)
    return checker.getTypeOfSymbolAtLocation(symbol,file)
  }
  function propTypes(value){
    const calls=value.getCallSignatures(), constructors=value.getConstructSignatures()
    return [...calls,...constructors].flatMap(s=>{
      const p=constructors.includes(s) ?
        (s.getReturnType().getProperty('props')??s.getParameters()[0]) : s.getParameters()[0]
      if(!p) return []
      const props=checker.getTypeOfSymbolAtLocation(p,file)
      return props.isUnion()?props.types:[props]
    })
  }
  return {lookup,propTypes,checker,file}
}
export function buttonCard(){
  const {lookup,propTypes}=declarations()
  const names=propTypes(lookup('Button')).flatMap(t=>t.getProperties().map(p=>p.name))
  return {
    package:manifest.name,version:manifest.version,exportName:'Button',
    fields:[...new Set(names)].sort(),
    guidance:'预览不提交。显式提交用 htmlType。导航使用链接分支。'
  }
}
