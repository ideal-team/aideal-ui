import {Input} from '@aideal/ui'
import {departments,routing} from './departments.mjs'
import {Help} from './Help.js'
import {useState,useCallback} from 'react'
import {Form,Button} from '@aideal/ui'
import {money,type Batch} from './orders.js'
import {ledger,type Request} from './ledger.mjs'
import {Proof} from './Proof.js'
const service=ledger(true)
let serial=0
const required=(value:string)=>value.trim()?'':'请填写此项'
export function Application({ids,cents,readonly}:Batch){
  const store=Form.useForm({reason:'',address:'',department:'D1',note:''})
  const [pending,setPending]=useState<Request>()
  const [notice,tell]=useState('')
  const [lost,simulate]=useState(false)
  const [back,returnGoods]=useState(false)
  const [proof,attach]=useState<{id?:string;waiting:boolean}>({waiting:false})
  const report=useCallback((id:string|undefined,waiting:boolean)=>attach({id,waiting}),[])
  const frozen=readonly||!!pending
  async function send(input:Request,lose:boolean){
    if(readonly)return
    try{
      const saved=service.submit(input,lose)
      setPending(undefined)
      tell(saved.receipt+' 已登记 · '+saved.request.ids.join('、'))
    }catch{
      setPending(input)
      tell('响应丢失，结果待核对。重试会沿用原申请号。')
    }
  }
  return <>
    {readonly&&<p role="status">只读模式，不能申请退款。</p>}
    <Form store={store} onFinish={async values=>{
      if(frozen||!ids.length||proof.waiting)return
      const input:Request={ids:[...ids],cents,...routing(values.department,values.note),key:'apply-'+(++serial),reason:values.reason.trim(),
        ...(back?{address:values.address.trim()}:{}),...(proof.id?{proof:proof.id}:{})}
      await send(input,lost)
    }}>
      <fieldset disabled={frozen}>
        <Form.Item name="reason" label="退款理由" validate={required}/>
        <label><input type="checkbox" checked={back} onChange={e=>returnGoods(e.target.checked)}/> 需要寄回</label>
        {back&&<Form.Item name="address" label="寄回地址" validate={required}/>}
        <Form.Item name="department" label="受理部门" validate={required}>
          {({onChange,...props})=><select {...props} onChange={e=>onChange(e.target.value)}>
            {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
          </select>}
        </Form.Item>
        <Form.Item name="note" label="备注（可选）">
          {props=><Input.TextArea {...props} rows={2}/>}
        </Form.Item>
        <Proof report={report}/>
        <label><input type="checkbox" checked={lost} onChange={e=>simulate(e.target.checked)}/> 模拟首次响应丢失</label>
        <Button htmlType="submit" disabled={frozen||!ids.length||proof.waiting}>提交模拟申请</Button>
      </fieldset>
    </Form>
    {notice&&<p role="status">{notice}</p>}
    {pending&&<><p>待核对批次 {pending.key} · {pending.ids.join('、')} · {money(pending.cents)}</p>
      <Button disabled={readonly} onClick={()=>void send(pending,false)}>重试原申请</Button></>}
    <details open><summary>模拟服务记录 · {service.history().length} 条</summary>
      {service.history().map(({receipt,request:r})=><p className="subtle" key={receipt}>{receipt}　{r.ids.join('、')}　{money(r.cents)} · {r.reason} · {r.department} {r.note} {r.address} {r.proof}</p>)}
    </details>
    <Help/>
  </>
}
