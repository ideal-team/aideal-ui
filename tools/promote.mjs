import { createHash } from 'node:crypto'
export const identify = (version,bytes) =>
  version + '@' + createHash('sha256').update(bytes).digest('hex')
export function promote(store,job,interrupt=false){
  const {version,bytes,passed,approved,previous} = job
  const id = identify(version,bytes)
  if (passed!==id || approved!==id) throw Error('检查或人工批准缺失')
  if (store.versions.has(version) && store.versions.get(version)!==id) throw Error('版本冲突')
  if (store.latest===version && store.versions.get(version)===id) return 'unchanged'
  if (store.latest!==previous) throw Error('渠道已变化')
  if (!store.versions.has(version)) store.versions.set(version,id)
  if (interrupt) throw Error('模拟断网')
  store.latest = version
  return 'promoted'
}
