export type BubblePart = {kind:'text'|'code'|'error',text:string}
export function Bubble({parts,label='助手回答'}:{parts:readonly BubblePart[],label?:string}){
  return <article aria-label={label} style={{minWidth:0,maxWidth:'100%'}}>
    {parts.map(({kind,text},i)=>{
      if(kind==='code') return <pre key={i} role="region" tabIndex={0}
        aria-label={label+' 代码片段 '+(i+1)}
        style={{overflowX:'auto',maxWidth:'100%',whiteSpace:'pre'}}>
        <code>{text}</code>
      </pre>
      return <p key={i} role={kind==='error'?'status':undefined}
        style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>
        {kind==='error'?'回答提示　':''}{text}
      </p>
    })}
  </article>
}
