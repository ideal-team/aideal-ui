import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function delegateEvent<Args extends unknown[], Result>(slot:{current:(...a:Args)=>Result}) {
  return (...args:Args) => slot.current(...args)
}

const useCommit = typeof window === 'undefined' ? useEffect : useLayoutEffect
export function useStableEvent<Args extends unknown[], Result>(fn:(...a:Args)=>Result) {
  const slot = useRef(fn)
  useCommit(() => { slot.current = fn }, [fn])
  const [forward] = useState(() => delegateEvent(slot))
  return forward
}
