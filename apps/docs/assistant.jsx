import {useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AssistantPanel,replyGate} from '@aideal/ui'
const {rows,events}=JSON.parse(document.querySelector('#record').textContent)
function Demo(){
  const [reply,show]=useState(null)
  const gate=useMemo(()=>replyGate('demo',show),[])
  useEffect(()=>()=>gate.stop(),[gate])
  function play(){
    const timers=[]
    const job=gate.begin(String(performance.now()),()=>timers.forEach(clearTimeout))
    events.forEach((event,i)=>{
      timers.push(setTimeout(()=>job.emit(event.kind,event.text),(i+1)*700))
    })
  }
  return <>
    <header>AiDeal UI　/　120　·　离线实验</header>
    <h1>查证一个组件用法</h1>
    <p>试试“多行”或“退款”。对比两个 Modal 示例，找出不能使用的属性。</p>
    <AssistantPanel entries={rows}/>
    <aside>
      <h2>预览订单会提交表单吗？</h2>
      <p role="status">{reply?.text||'本地样本重放，无需连接模型。'}
        {reply?.state==='stop'&&' （已停止）'}</p>
      <button onClick={play}>重放回答</button>{' '}
      <button onClick={()=>gate.stop()} disabled={reply?.state!=='streaming'}>停止</button>
    </aside>
  </>
}
createRoot(document.querySelector('#demo')).render(<Demo/>)
