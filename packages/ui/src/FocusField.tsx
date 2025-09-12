import { useImperativeHandle, useMemo, useRef, type Ref } from 'react'

export type FocusHandle = {focus:()=>void}
export function joinRefs<T>(...refs:(Ref<T>|undefined)[]) {
  return (node:T|null) => {
    if (node === null) return
    const undo:(()=>void)[] = []
    function clear() {
      while (undo.length) undo.pop()!()
    }
    try {
      for (const ref of refs) {
        if (!ref) continue
        if (typeof ref === 'function') {
          const cleanup = ref(node)
          undo.push(typeof cleanup === 'function' ? cleanup : () => {ref(null)})
        } else {
          ref.current = node
          undo.push(() => {if (ref.current === node) ref.current = null})
        }
      }
    } catch (error) { clear(); throw error }
    return clear
  }
}

export function FocusField({label,ref,observe}:{label:string,ref?:Ref<FocusHandle>,observe?:Ref<HTMLInputElement>}) {
  const field = useRef<HTMLInputElement>(null)
  const attach = useMemo(() => joinRefs(field,observe),[observe])
  useImperativeHandle(ref,() => ({focus:() => field.current?.focus()}),[])
  return <label>{label}<input ref={attach}/></label>
}
