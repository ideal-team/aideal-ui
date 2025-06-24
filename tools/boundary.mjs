import ts from 'typescript'
import {isBuiltin} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import {dirname,resolve,relative} from 'node:path'
export function boundary(start,read=p=>readFileSync(p,'utf8')){
  const seen=new Set()
  function visit(file,trail){
    if(seen.has(file))return
    seen.add(file)
    const chain=[...trail,relative('.',file)]
    const tree=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true)
    function walk(node){
      const spec=(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))?node.moduleSpecifier:
        ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword?node.arguments[0]:null
      if(spec&&ts.isStringLiteral(spec)){
        const id=spec.text
        if(isBuiltin(id)||/(^|\/)(tools|apps)\//.test(id))throw Error([...chain,id].join(' → '))
        if(id.startsWith('.')&&!id.endsWith('.css')){
          const base=resolve(dirname(file),id.replace(/\.js$/,''))
          const next=[base+'.ts',base+'.tsx',base+'/index.ts',base].find(p=>existsSync(p))??base+'.ts'
          visit(next,chain)
        }
      }
      ts.forEachChild(node,walk)
    }
    walk(tree)
  }
  visit(resolve(start),[])
}
