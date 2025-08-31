export const keys=['accent','space']
export function verifyKeys(values,source,refs){
  for(const key of refs)if(!keys.includes(key)||!Object.hasOwn(values,key))throw Error(source+' 使用了失效的 '+key)
}
