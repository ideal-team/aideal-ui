export const tasks=[
  {id:'preview',prompt:'在退款表单中只展示核对结果，不提交。'},
  {id:'branch',prompt:'开票网点只能从公司列表选，保存网点编号。'},
  {id:'note',prompt:'理由允许换行，必须可通过标签识别。'}
]
export function score(rows,expected=tasks){
  if(rows.length!==expected.length || !expected.every(t=>rows.some(x=>x.id===t.id)))
    throw Error('样本缺失或重复')
  const result={}
  for(const key of ['choice','compile','success']){
    const values=rows.map(r=>r[key])
    if(!values.every(x=>typeof x==='boolean')) throw Error('判定缺失 '+key)
    result[key]=[values.filter(Boolean).length,values.length]
  }
  result.failures=rows.filter(r=>!r.success).map(x=>x.id)
  return result
}
// 手工夹具，仅用于验收统计代码。
export const fixture=(...bits)=>bits.map((code,i)=>({
  id:tasks[i].id,choice:code[0]==='1',compile:code[1]==='1',success:code[2]==='1'
}))
