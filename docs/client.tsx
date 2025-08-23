import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {ConfigProvider} from '@aideal/ui'
import Preview from './button-preview.js'
function App(){
  const [dark,toggle]=useState(false)
  return <ConfigProvider theme={dark?'dark':'light'}>
    <button type="button" onClick={()=>toggle(v=>!v)}>切换主题</button>
    <label>订单备注 <input /></label>
    <p role="alert">发票抬头待补充</p>
    <Preview/>
  </ConfigProvider>
}
createRoot(document.getElementById('app')!).render(<App/>)
