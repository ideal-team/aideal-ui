import {useState,useEffect} from 'react'
import {createUploadQueue} from '@aideal/ui'
export function Proof({report}:{report:(id:string|undefined,pending:boolean)=>void}){
  const [text,show]=useState('')
  const [queue]=useState(()=>createUploadQueue(1,async(file,signal)=>{
    await new Promise(done=>setTimeout(done,450))
    if(signal.aborted)throw Error('已取消')
    return 'local/'+file.name
  }))
  useEffect(()=>{
    const off=queue.subscribe(()=>{
      const row=queue.read('proof')
      show(row?.state==='done'?'已确认 '+row.url:row?'凭证确认中…':'')
      report(row?.url,!!row&&row.state!=='done')
    })
    return ()=>{off();queue.clear()}
  },[queue,report])
  return <details><summary>附加凭证（可选）</summary>
    <label>本地文件<input type="file" onChange={e=>{
      queue.remove('proof')
      const file=e.target.files?.[0]
      if(file)queue.add('proof',file)
      e.target.value=''
    }}/></label>
    {text&&<p>{text} <button type="button" onClick={()=>queue.remove('proof')}>移除</button></p>}
  </details>
}
