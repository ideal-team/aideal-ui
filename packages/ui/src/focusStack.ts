type ReturnPoint = { trigger:HTMLElement, fallback:()=>HTMLElement|null, close:()=>void }
export function restoreFocus(target:HTMLElement|null) {
  if (!target?.isConnected || target.matches(':disabled')) return false
  target.focus({preventScroll:true})
  return target.ownerDocument.activeElement === target
}

export function focusLayers(doc:Document) {
  const stack:ReturnPoint[] = []
  function onKey(e:KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.repeat) return
    const top = stack.at(-1)
    if (!top) return
    e.preventDefault()
    top.close()
  }
  return function enter(point:ReturnPoint) {
    const record = {...point}
    if (!stack.length) doc.addEventListener('keydown',onKey)
    stack.push(record)
    return () => {
      const index = stack.indexOf(record)
      if (index < 0) return
      const wasTop = index === stack.length-1
      stack.splice(index,1)
      if (!stack.length) doc.removeEventListener('keydown',onKey)
      if (wasTop && !restoreFocus(record.trigger)) restoreFocus(record.fallback())
    }
  }
}
