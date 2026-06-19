import ts from 'typescript'
import {declarations} from './reader.mjs'
export function variantReader(env=declarations()){
  const {lookup,propTypes,checker,file}=env
  const typeOf=p=>checker.getTypeOfSymbolAtLocation(p,file)
  return path=>{
    const [root,...steps]=path.split('.')
    let value=lookup(root)
    for(const step of steps){
      const member=value.getProperty(step)
      if(!member) throw Error('未知成员 '+path)
      value=typeOf(member)
    }
    return propTypes(value).map(branch=>Object.fromEntries(
      branch.getProperties().map(p=>[p.name,{
        optional:!!(p.flags & ts.SymbolFlags.Optional),
        type:checker.typeToString(typeOf(p),undefined,ts.TypeFormatFlags.NoTruncation)
          .replace(/import\("[^"]+"\)\./g,'')
      }])
    ))
  }
}
