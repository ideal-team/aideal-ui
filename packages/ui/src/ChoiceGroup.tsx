import type {ComponentPropsWithRef,ReactNode} from 'react'
import {useConfig} from './config.js'

export type RadioProps = Omit<ComponentPropsWithRef<'input'>,'type'|'children'> & {children:ReactNode}
export function RadioControl({disabled,children,...props}:RadioProps) {
  const config = useConfig()
  return <label><input {...props} type="radio" disabled={disabled ?? config.disabled}/>{children}</label>
}

export function changeChoice(selected:readonly string[],item:{value:string,disabled?:boolean},checked:boolean) {
  const next = new Set(selected)
  if (!item.disabled) {
    if (checked) next.add(item.value)
    else next.delete(item.value)
  }
  return [...next]
}
