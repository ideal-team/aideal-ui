import {CodeBlock,type CodeBlockProps} from './CodeBlock.js'
type Block={kind:'text',value:string}|{kind:'code',lang:string,value:string,pending:boolean}
export function splitMarkdown(source:string){
  const blocks:Block[]=[]
  let lines:string[]=[],lang:string|undefined
  function flush(pending:boolean){
    const value=lines.join('\n')
    if(lang!==undefined)blocks.push({kind:'code',lang,value,pending})
    else if(lines.length)blocks.push({kind:'text',value})
    lines=[]
  }
  for(const line of source.split(/\r\n?|\n/)){
    const fence=/^```([\w+#.-]*)[ \t]*$/.exec(line)
    if(lang===undefined && fence){flush(false);lang=fence[1]}
    else if(lang!==undefined && fence?.[1]===''){flush(false);lang=undefined}
    else lines.push(line)
  }
  flush(true)
  return blocks
}
export type MarkdownProps=Pick<CodeBlockProps,'children'|'onCopyCode'>
export function Markdown({children,onCopyCode}:MarkdownProps){
  return <div>{splitMarkdown(children).map((item,i)=>item.kind==='code'?
    <CodeBlock key={i} lang={item.lang} pending={item.pending}
      onCopyCode={onCopyCode}>{item.value}</CodeBlock>:
    <p key={i} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{item.value}</p>
  )}</div>
}
