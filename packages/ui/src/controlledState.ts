import { useState } from 'react'

export function visibleValue<T>(value:T | undefined, local:T):T {
  return value === undefined ? local : value
}

export function useControllableState<T>(value:T | undefined, initial:T, onChange?:(next:T)=>void) {
  const [origin] = useState(() => initial)
  const [local, setLocal] = useState(() => origin)
  const current = visibleValue(value, local)
  function request(next:T) {
    if (Object.is(current, next)) return
    if (value === undefined) setLocal(() => next)
    onChange?.(next)
  }
  return [current, request, () => request(origin)] as const
}
