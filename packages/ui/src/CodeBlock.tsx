import {useConfig} from './config.js'
export type CodeBlockProps={
  children:string
  lang?:string
  pending?:boolean
  onCopyCode?:(code:string)=>void
}
export function CodeBlock({children,lang,pending=false,onCopyCode}:CodeBlockProps){
  const {disabled}=useConfig()
  return <figure style={{marginInline:0,minWidth:0}}>
    <figcaption>
      <bdi>{lang||'代码'}</bdi>
      {pending?'（接收中）':onCopyCode&&
        <button type="button" disabled={disabled} onClick={()=>onCopyCode(children)}>复制代码</button>}
    </figcaption>
    <pre dir="ltr" role="region" tabIndex={0} aria-label={(lang||'示例')+' 代码'}
      style={{overflowX:'auto'}}><code>{children}</code></pre>
  </figure>
}
