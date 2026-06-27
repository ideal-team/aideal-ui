export function choose(query){
  const rules=[
    [/新店也能|允许自填|允许新增|可填陌生|临时名称|任意文字/,'AutoComplete'],
    [/保存编号|限定名单|现有列表|只交ID|只能从|白名单/,'Select'],
    [/逐层|分级|省市区|整条路径|沿目录/,'Cascader']
  ]
  const hits=rules.filter(([r])=>r.test(query)).map(([,name])=>name)
  return hits.length===1 ? {name:hits[0]} :
    {ask:'未匹配时能录入新名称吗？保存文字、编号还是路径？',candidates:hits}
}
