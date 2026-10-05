import {Button} from '@aideal/ui'
export function Desk({readonly}:{readonly:boolean}){
  return <section><h2>订单 A17</h2><p>南站店 · ¥128.00</p>
    <Button disabled={readonly} onClick={()=>window.alert('预览 A17')}>预览申请</Button>
  </section>
}
