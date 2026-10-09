import type {Batch} from './orders.js'
export function Application({ids,readonly}:Batch){
  return <p>{readonly?'当前账号只读':ids.length?'请核对选中编号':'尚未创建申请'}</p>
}
