import {routing} from './departments.mjs'
export function ledger(requireDepartment=false){
  const records=new Map()
  function submit(input,dropReply=false){
    const copy=structuredClone(input)
    if(!copy.key||!copy.ids.length||!copy.reason.trim())throw Error('申请不完整')
    if(requireDepartment)routing(copy.department,copy.note??'')
    const old=records.get(copy.key)
    if(old){
      if(JSON.stringify(old.request)!==JSON.stringify(copy))throw Error('申请号已绑定其他内容')
      return structuredClone(old)
    }
    const saved={receipt:'RF-'+String(records.size+1).padStart(4,'0'),request:copy}
    records.set(copy.key,saved)
    if(dropReply)throw Error('已登记，回复丢失')
    return structuredClone(saved)
  }
  return {submit,history:()=>structuredClone([...records.values()])}
}
