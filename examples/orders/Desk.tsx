import {useState} from 'react'
import {Table,Input,togglePage} from '@aideal/ui'
import {money,orders,query,restore} from './orders.js'
import {Application} from './Application.js'
export function Desk({readonly}:{readonly:boolean}){
  const [filter,search]=useState(''),[reverse,sort]=useState(false),[current,go]=useState(1)
  const [ids,select]=useState(()=>restore(location.search))
  const page=query(filter,reverse,current)
  const cents=orders.reduce((sum,r)=>sum+(ids.has(r.id)?r.cents:0),0)
  function change(next:Set<string>){
    const url=new URL(location.href)
    url.searchParams.delete('pick')
    next.forEach(id=>url.searchParams.append('pick',id))
    try{history.replaceState(null,'',url)}catch{/* 本地文件可能不允许更新地址 */}
    select(next)
  }
  return <div className="split"><section>
    <div className="tools"><h2>可申请订单</h2>
      <Input aria-label="查找订单" type="search" placeholder="订单号或门店" value={filter}
        onChange={s=>{search(s);go(1)}}/>
      <button onClick={()=>{sort(!reverse);go(1)}}>{reverse?'恢复排序':'反转排序'}</button>
    </div>
    <div className="table">
      <Table rows={page.rows} rowKey={r=>r.id} caption={`查询到 ${page.total.toLocaleString('zh-CN')} 条记录`}
        columns={[
          {field:'index',title:'选择',render:(_,r)=><input type="checkbox" aria-label={'选择 '+r.id}
            checked={ids.has(r.id)} disabled={readonly}
            onChange={e=>change(togglePage(ids,[r],e.target.checked))}/>},
          {field:'id',title:'订单号'},{field:'shop',title:'门店'},
          {field:'cents',title:'实付',render:money}
        ]}/>
    </div>
    {!page.total&&<p>没有匹配订单，清空搜索词即可返回。</p>}
    <div className="foot">
      <button disabled={!page.total||readonly} onClick={()=>change(togglePage(ids,page.rows,!page.rows.every(r=>ids.has(r.id))))}>
        {page.total&&page.rows.every(r=>ids.has(r.id))?'取消本页':'选中本页'}</button>
      <button disabled={page.page===1} onClick={()=>go(page.page-1)}>上一页</button>
      <span>{page.page} / {page.pages}</span>
      <button disabled={page.page===page.pages} onClick={()=>go(page.page+1)}>下一页</button>
    </div>
    <p className="subtle">试着勾选 A17，再到第二页勾选 B04。反转排序后核对右侧编号。</p>
    {ids.size>0&&<button disabled={readonly} onClick={()=>change(new Set())}>清空选择</button>}
  </section><aside>
    <h2>退款申请</h2>
    <div className="summary"><span>已选 {ids.size} 笔</span><b>{money(cents)}</b></div>
    <p className="subtle">{[...ids].join(' · ')||'请先选择订单'}</p>
    <Application ids={[...ids].sort()} cents={cents} readonly={readonly}/>
  </aside></div>
}
