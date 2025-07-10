import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
function check(path,text){
  const tree=ts.createSourceFile(path,text,ts.ScriptTarget.Latest)
  for(const node of tree.statements){
    if(!ts.isImportDeclaration(node)&&!ts.isExportDeclaration(node))continue
    const id=node.moduleSpecifier?.text
    if(id?.startsWith('@aideal/ui/')&&id!=='@aideal/ui/style.css')throw Error(path+' 引用了内部文件 '+id)
  }
}
for(const f of ['apps/docs/index.mjs','apps/trial/index.mjs'])check(f,readFileSync(f,'utf8'))
assert.throws(()=>check('bad.mjs',"import '@aideal/ui/dist/Button.js'"),/bad.mjs 引用了内部文件/)
