import {useConfig} from './config.js'
export type DraftFile={id:string,file:File}
export type AttachmentRejection={file:File,reason:'文件过大'|'数量已满'}
export type AttachmentsProps={
  items:readonly DraftFile[]
  onAdd:(file:File)=>void
  onRemove:(id:string)=>void
  onReject?:(bad:AttachmentRejection[])=>void
  maxCount?:number
  maxBytes?:number
  disabled?:boolean
  accept?:string
}
export function selectAttachments(files:readonly File[],remaining:number,maxBytes:number){
  const accepted:File[]=[],rejected:AttachmentRejection[]=[]
  for(const file of files){
    if(file.size>maxBytes) rejected.push({file,reason:'文件过大'})
    else if(accepted.length>=Math.floor(remaining)) rejected.push({file,reason:'数量已满'})
    else accepted.push(file)
  }
  return {accepted,rejected}
}
export function Attachments({items,onAdd,onRemove,onReject,accept,disabled,
  maxCount=Infinity,maxBytes=Infinity}:AttachmentsProps){
  const config=useConfig()
  const locked=disabled??config.disabled
  return <div>
    <label>添加附件<input type="file" multiple={maxCount>1} accept={accept}
      disabled={locked} onChange={e=>{
        const field=e.currentTarget
        const picks=Array.from(field.files??[])
        field.value=''
        const result=selectAttachments(picks,maxCount-items.length,maxBytes)
        for(const file of result.accepted)onAdd(file)
        onReject?.(result.rejected)
      }}/></label>
    <ul>{items.map(({id,file},i)=><li key={id}>
      <bdi>{file.name}</bdi>（{file.size} 字节）
      <button type="button" disabled={locked} aria-label={'移除第 '+(i+1)+' 个附件 '+file.name}
        onClick={()=>onRemove(id)}>移除</button>
    </li>)}</ul>
  </div>
}
