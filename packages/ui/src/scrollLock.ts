const locks = new WeakMap<Document,{count:number,restore:()=>void}>()

export function lockScroll(doc:Document) {
  let lock = locks.get(doc)
  if (!lock) {
    const root = doc.documentElement, win = doc.defaultView
    if (!win) throw new Error('文档没有可用的窗口')
    const {style} = root
    const keys = ['overflow','padding-inline-end']
    const before = keys.map(key => [key,style.getPropertyValue(key),style.getPropertyPriority(key)] as const)
    const css = win.getComputedStyle(root)
    const padding = parseFloat(css.paddingInlineEnd) || 0
    const gap = css.scrollbarGutter?.includes('stable') ? 0 : Math.max(0,win.innerWidth-root.clientWidth)
    const x = win.scrollX, y = win.scrollY
    style.setProperty('overflow','hidden','important')
    if (gap) style.setProperty('padding-inline-end', (padding+gap)+'px','important')
    lock = { count:0, restore() {
      for (const [key,value,priority] of before) {
        if (value) style.setProperty(key,value,priority)
        else style.removeProperty(key)
      }
      win.scrollTo({left:x,top:y,behavior:'instant'})
    }}
    locks.set(doc,lock)
  }
  const held = lock
  held.count++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--held.count === 0) { locks.delete(doc); held.restore() }
  }
}
