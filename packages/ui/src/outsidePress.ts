export function isInsideLayer(roots:readonly HTMLElement[], event:Event) {
  const path = event.composedPath?.() ?? []
  if (path.length) return roots.some(root => path.includes(root))
  return roots.some(root => {
    const NodeType = root.ownerDocument.defaultView?.Node
    return NodeType && event.target instanceof NodeType && root.contains(event.target)
  })
}

export function listenOutside(roots:readonly HTMLElement[], onOutside:(event:PointerEvent)=>void) {
  const doc = roots[0]?.ownerDocument
  if (!doc || roots.some(root => root.ownerDocument !== doc)) {
    throw new Error('需要同一文档里的触发器或面板')
  }
  function handle(event:PointerEvent) {
    if (!isInsideLayer(roots,event)) onOutside(event)
  }
  doc.addEventListener('pointerdown',handle,true)
  return () => doc.removeEventListener('pointerdown',handle,true)
}
