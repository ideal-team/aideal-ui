import {useEffect, useLayoutEffect, useState, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {useConfig} from './config.js'

export function copyLayerTheme(source:Pick<CSSStyleDeclaration,'getPropertyValue'|'direction'>, target:CSSStyleDeclaration) {
  for (const key of ['--ad-accent','--ad-space']) {
    const value = source.getPropertyValue(key)
    if (value) target.setProperty(key,value)
    else target.removeProperty(key)
  }
  target.direction = source.direction
}

const useMountEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
export function LayerPortal({anchor,container,children}:{
  anchor:HTMLElement|null, container?:HTMLElement, children:ReactNode
}) {
  const [host, setHost] = useState<HTMLDivElement|null>(null)
  useConfig()
  useMountEffect(() => {
    if (!anchor) { setHost(null); return }
    const doc = anchor.ownerDocument
    if (container && container.ownerDocument !== doc) throw new Error('挂载点与触发器需要同一文档')
    const el = doc.createElement('div')
    ;(container ?? doc.body).append(el)
    setHost(el)
    return () => el.remove()
  },[anchor,container])
  useMountEffect(() => {
    const win = anchor?.ownerDocument.defaultView
    if (win && anchor && host && !container) copyLayerTheme(win.getComputedStyle(anchor),host.style)
  })
  return anchor && host ? createPortal(children,host) : null
}
