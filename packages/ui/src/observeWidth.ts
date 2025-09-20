type FrameClock = {
  requestAnimationFrame:(fn:FrameRequestCallback)=>number
  cancelAnimationFrame:(id:number)=>void
}
export function widthBatch(clock:FrameClock, write:(width:number)=>void) {
  let pending:number|undefined, last:number|undefined, next = 0, stopped = false
  return {
    push(width:number) {
      if (stopped) return
      next = width
      if (pending !== undefined) return
      pending = clock.requestAnimationFrame(() => {
        pending = undefined
        if (stopped || next === last) return
        last = next
        write(next)
      })
    },
    stop() {
      stopped = true
      if (pending !== undefined) clock.cancelAnimationFrame(pending)
    }
  }
}

export function observeWidth(node:HTMLElement, write:(width:number)=>void) {
  const win = node.ownerDocument.defaultView
  if (!win?.ResizeObserver) throw new Error('当前窗口缺少 ResizeObserver')
  const batch = widthBatch(win,write)
  const observer = new win.ResizeObserver(entries => {
    for (const entry of entries) batch.push(entry.contentRect.width)
  })
  observer.observe(node)
  return () => { observer.disconnect(); batch.stop() }
}
