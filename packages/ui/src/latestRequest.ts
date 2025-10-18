import {useEffect, useState} from 'react'

export function createLatest<T>() {
  let version = 0, active:AbortController|undefined
  function cancel() {
    version++
    const previous = active
    active = undefined
    previous?.abort()
  }
  async function run(task:(signal:AbortSignal)=>Promise<T>,commit:(value:T)=>void,fail?:(error:unknown)=>void) {
    const ticket = ++version
    const previous = active, controller = new AbortController()
    active = controller
    previous?.abort()
    if (ticket !== version) return
    let result:T
    try {
      result = await task(controller.signal)
    } catch (error) {
      if (ticket === version) {
        if (!fail) throw error
        fail(error)
      }
      return
    } finally {
      if (ticket === version) active = undefined
    }
    if (ticket === version) commit(result)
  }
  return {run,cancel}
}

export function useLatestRequest<T>() {
  const [manager] = useState(() => createLatest<T>())
  useEffect(() => manager.cancel,[manager])
  return manager
}
