import ts from 'typescript'
export function migrate(text){
  const file=ts.createSourceFile('order.tsx',text,ts.ScriptTarget.Latest,true)
  const names=new Set(), edits=[], review=[]
  for(const s of file.statements){
    if(!ts.isImportDeclaration(s)||s.moduleSpecifier.text!=='@aideal/ui') continue
    const b=s.importClause?.namedBindings
    if(b && ts.isNamedImports(b)) for(const x of b.elements)
      if((x.propertyName??x.name).text==='ActionLabel') names.add(x.name.text)
  }
  function visit(n){
    if((ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)) && names.has(n.tagName.getText(file))){
      const attrs=n.attributes.properties
      const old=attrs.find(a=>a.name?.text==='iconPosition')
      if(old && attrs.some(a=>ts.isJsxSpreadAttribute(a)||a.name?.text==='iconPlacement'))
        review.push(file.getLineAndCharacterOfPosition(n.getStart(file)).line+1)
      else if(old) edits.push([old.name.getStart(file),old.name.end])
    }
    ts.forEachChild(n,visit)
  }
  visit(file)
  for(const [from,to] of edits.reverse()) text=text.slice(0,from)+'iconPlacement'+text.slice(to)
  return {text,review}
}
