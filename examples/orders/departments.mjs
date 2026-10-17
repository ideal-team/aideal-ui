export const departments=[{id:'D1',name:'运营组'},{id:'D2',name:'门店组'}]
export function routing(value,note){
  if(!departments.some(d=>d.id===value))throw Error('部门编号无效')
  return {department:value,note:note.trim()}
}
