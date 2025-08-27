import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {ConfigProvider} from '@aideal/ui'
import Preview from './button-preview.js'
function App(){
  const [dark,toggle]=useState(false)
  const [english,translate]=useState(false)
  const [rtl,reverse]=useState(false)
  return <ConfigProvider locale={english?'en-US':'zh-CN'} dir={rtl?'rtl':'ltr'} theme={dark?'dark':'light'}>
    <button type="button" onClick={()=>toggle(v=>!v)}>切换主题</button>
    <button type="button" onClick={()=>translate(v=>!v)}>中 / EN</button>
    <button type="button" onClick={()=>reverse(v=>!v)}>LTR / RTL</button>
    <label>订单备注 <input /></label>
    <p role="alert">发票抬头待补充</p>
    <Preview/>
  </ConfigProvider>
}
createRoot(document.getElementById('app')!).render(<App/>)
