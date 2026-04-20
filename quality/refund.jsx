import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Modal, Drawer, Form, createFormStore } from '@aideal/ui'
import '@aideal/ui/style.css'

function App() {
  const [store] = useState(() => createFormStore({ id: 'A17' }))
  const [refund, setRefund] = useState(false)
  const [shop, setShop] = useState(false)
  const [result, setResult] = useState('')
  return <main>
    <h1>订单退款</h1>
    <Form store={store} onFinish={async ({ id }) => { setResult('已登记 ' + id) }}>
      <Form.Item name="id" label="查询订单" validate={id => id.trim() ? '' : '请填写订单号'} />
      <Button onClick={() => setRefund(true)}>预览退款</Button>
      <Button htmlType="submit">提交申请</Button>
    </Form>
    <output>{result}</output>
    <Modal open={refund} title="确认退款" onClose={() => setRefund(false)}>
      <Button onClick={() => setShop(true)}>核对门店</Button>
      <Drawer open={shop} title="门店资料" onClose={() => {
        setShop(false)
        if (window.closeBoth) setRefund(false)
      }}>东湖店</Drawer>
    </Modal>
  </main>
}

createRoot(document.getElementById('app')).render(<App />)
