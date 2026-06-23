import ts from 'typescript'
import {resolve} from 'node:path'
export const examples = [
  {id:'button-submit', name:'Button', jsx:'<Button htmlType="submit">确认</Button>'},
  {id:'button-busy', name:'Button', jsx:'<Button busy>确认</Button>', reject:'busy'},
  {id:'modal-open',name:'Modal',jsx:'<Modal open title="退款" onClose={()=>{}}>核对</Modal>'},
  {id:'store-one',name:'Select',jsx:'<Select label="门店" options={[]} value="" onChange={()=>{}} />'},
  {id:'remarks',name:'Input.TextArea',jsx:'<Input.TextArea aria-label="备注" />'}
]
export function checkSources(sources){
  const options={strict:true,noEmit:true,skipLibCheck:true,types:['react'],
    jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.NodeNext,target:ts.ScriptTarget.ES2022}
  const host=ts.createCompilerHost(options)
  const paths=sources.map((_,i)=>resolve('case-'+i+'.tsx'))
  const normal=host.getSourceFile
  host.getSourceFile=(name,...args)=>{
    const i=paths.indexOf(name)
    return i<0?normal(name,...args):ts.createSourceFile(name,sources[i],options.target,true)
  }
  const program=ts.createProgram(paths,options,host)
  if(program.getOptionsDiagnostics().length || program.getGlobalDiagnostics().length)
    throw Error('请先检查类型环境')
  return paths.map(path=>{
    const file=program.getSourceFile(path)
    return [...program.getSyntacticDiagnostics(file),...program.getSemanticDiagnostics(file)]
      .map(d=>({code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,' ')}))
  })
}
export const asSource=({name,jsx})=>
  "import {"+name.split('.')[0]+"} from '@aideal/ui'\nexport const example="+jsx
export function verified(){
  const results=checkSources(examples.map(asSource))
  return examples.filter((x,i)=>{
    const errors=results[i]
    const ok=x.reject ?
      errors.length===1 && errors[0].code===2322 && errors[0].message.includes(x.reject) :
      errors.length===0
    if(!ok) throw Error(x.id+JSON.stringify(errors))
    return !x.reject
  })
}
