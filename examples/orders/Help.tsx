import {useState,useEffect,useRef} from 'react'
import {Bubble,Sender,replyGate,type Reply} from '@aideal/ui'
export function Help(){
  const [draft,edit]=useState('')
  const [reply,show]=useState<Reply>()
  const [gate]=useState(()=>replyGate('support',show))
  const serial=useRef(0)
  useEffect(()=>()=>gate.stop(),[gate])
  function answer(q:string){
    const text=q.includes('部门')?'部门只能从名单里选，保存的是 D1 或 D2。备注可以自由填写。':
      q.includes('重试')?'先核对模拟服务记录，再点“重试原申请”。同一申请不会重复记账。':
      '勾选第一页的 A17，再勾选第二页的 B04。两笔合计 210 元。也可以问我部门或重试规则。'
    let i=0
    const task=gate.begin(String(++serial.current),()=>clearInterval(timer))
    const timer=setInterval(()=>{
      if(i<text.length)task.emit('delta',text[i++])
      else{clearInterval(timer);task.emit('done')}
    },45)
  }
  return <details><summary>操作答疑 · 离线演示</summary>
    <p className="subtle">试问“如何重试？” 回车发送，Shift + 回车换行。</p>
    <Sender value={draft} onChange={edit} onSend={answer}/>
    {reply?.state==='streaming'&&<button type="button" onClick={gate.stop}>停止</button>}
    {reply&&<Bubble parts={[{kind:'text',text:reply.text+(reply.state==='stop'?'（已停止）':'')}]}/>}
  </details>
}
