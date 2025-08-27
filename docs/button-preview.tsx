import {Button,useConfig,labelFor} from '@aideal/ui'
import {useState} from 'react'
import '@aideal/ui/style.css'
export default function Preview(){
  const {locale}=useConfig()
  const [count,change]=useState(0)
  const [message,tell]=useState('等待操作')
  return <form className="ad-checkout" onSubmit={e=>{e.preventDefault();change(c=>c+1);tell('已确认')}}>
    <h1>订单 #1024</h1>
    <Button onClick={()=>tell('已预览')}>{labelFor(locale,'preview')}</Button>{' '}
    <Button htmlType="submit">{labelFor(locale,'confirm')}</Button>
    <p role="status">{message} · 提交 {count} 次</p>
  </form>
}
