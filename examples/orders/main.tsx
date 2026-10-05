import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {ConfigProvider,Button,Select} from '@aideal/ui'
import '@aideal/ui/style.css'
import './page.css'
import {Desk} from './Desk.js'
const choices=[
  ['normal','正常'],['empty','没有结果'],['loading','加载中'],['error','查询失败'],['readonly','只读']
].map(([value,label])=>({value,label}))
function App(){
  const [mode,set]=useState('normal')
  return <ConfigProvider>
    <header><strong>AiDeal <span>／ 运营中心</span></strong>
      <Select label="演练场景" options={choices} value={mode} onChange={set}/>
    </header>
    <main><small>售后管理　/　退款处理</small><h1>订单工作台</h1>
      {mode==='normal'||mode==='readonly'?<Desk readonly={mode==='readonly'}/>:
        <section role="status"><h2>{{loading:'正在查找订单…',empty:'没有匹配的订单',error:'未能连接订单服务'}[mode]}</h2>
          <Button onClick={()=>set('normal')}>{mode==='error'?'重试':'返回订单'}</Button></section>}
      <footer>本地演练 · 数据均为虚构。刷新会重置进度，不会实际退款或上传文件。</footer>
    </main>
  </ConfigProvider>
}
createRoot(document.getElementById('app')!).render(<App/>)
