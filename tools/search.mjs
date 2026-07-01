export const entries=[
  ['Input','单行输入'],['Input.TextArea','多行输入与备注'],
  ['Button','提交、预览、链接'],['Modal','确认退款的对话框'],
  ['Select','固定选项，提交编号'],['AutoComplete','允许新文字的输入建议'],
  ['Cascader','逐层选择路径'],['Form','提交表单'],['Form.Item','字段与错误提示'],
  ['Table','按主键展示数据']
].map(([name,description])=>({name,description}))
export function search(raw, version, rows=entries){
  const q=raw.trim()
  if(!q)return []
  const exact=rows.find(x=>x.name===q)
  if(exact)return [{...exact,via:'exact'}]
  if(q==='MemoBox')return [{name:'Input.TextArea',via:version==='0.0.9'?'alias':'expired',validAt:'0.0.9'}]
  if(q.includes('.'))return []
  return rows.filter(x=>x.name.includes(q)||x.description.includes(q))
    .map(x=>({...x,via:x.name.includes(q)?'name':'description'}))
    .sort((a,b)=>Number(a.via==='description')-Number(b.via==='description') ||
      a.name.localeCompare(b.name,'en')).slice(0,5)
}
