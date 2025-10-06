type LayerSize = {width:number,height:number}
type AnchorRect = {left:number,top:number,right:number,bottom:number}
export function placeLayer(anchor:AnchorRect, size:LayerSize, viewport:LayerSize, gap = 8) {
  const upper = Math.min(viewport.height,Math.max(0,anchor.top-gap))
  const lower = Math.min(viewport.height,Math.max(0,viewport.height-anchor.bottom-gap))
  const side:'top'|'bottom' = lower >= size.height || lower >= upper ? 'bottom' : 'top'
  const maxHeight = side === 'bottom' ? lower : upper
  const width = Math.min(size.width,viewport.width), height = Math.min(size.height,maxHeight)
  const left = Math.max(0,Math.min(anchor.left,viewport.width-width))
  const start = side === 'bottom' ? anchor.bottom+gap : anchor.top-gap-height
  const top = Math.max(0,Math.min(start,viewport.height-height))
  return {left,top,maxWidth:viewport.width,maxHeight,side}
}

export function trackLayer(anchor:HTMLElement, layer:HTMLElement) {
  const doc = anchor.ownerDocument, win = doc.defaultView
  if (!win || layer.ownerDocument !== doc) throw new Error('定位需要同一窗口')
  let frame:number|undefined
  function schedule() {
    frame ??= win!.requestAnimationFrame(() => {
      frame = undefined
      const view = {width:doc.documentElement.clientWidth,height:doc.documentElement.clientHeight}
      const size = {width:Math.max(layer.scrollWidth,layer.offsetWidth),height:Math.max(layer.scrollHeight,layer.offsetHeight)}
      const p = placeLayer(anchor.getBoundingClientRect(),size,view)
      Object.assign(layer.style,{position:'fixed',boxSizing:'border-box',overflow:'auto',
        left:p.left+'px', top:p.top+'px', maxWidth:p.maxWidth+'px', maxHeight:p.maxHeight+'px'})
    })
  }
  const observer = new win.ResizeObserver(schedule)
  observer.observe(anchor)
  observer.observe(layer)
  win.addEventListener('scroll',schedule,true)
  win.addEventListener('resize',schedule)
  schedule()
  return () => {
    if (frame !== undefined) win.cancelAnimationFrame(frame)
    win.removeEventListener('scroll',schedule,true)
    win.removeEventListener('resize',schedule)
    observer.disconnect()
  }
}
