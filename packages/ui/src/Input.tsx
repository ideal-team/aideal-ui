import {useEffect,useLayoutEffect,useMemo,useRef,type ComponentPropsWithRef} from 'react'
import {useConfig} from './config.js'
import {useControllableState} from './controlledState.js'
import {joinRefs} from './FocusField.js'

type TextValue = {value?:string,defaultValue?:string,onChange?:(text:string)=>void}
type NativeTextProps<Tag extends 'input'|'textarea'> =
  Omit<ComponentPropsWithRef<Tag>,keyof TextValue|'type'|'children'|'onSearch'|'checked'|'defaultChecked'>
export type InputProps = NativeTextProps<'input'> & TextValue & {
  type?:'text'|'search'|'tel'|'email'|'password'|'url'
  onSearch?:(text:string)=>void
}

export function searchKey(key:string,composing:boolean,nativeComposing:boolean,code:number) {
  return key === 'Enter' && !composing && !nativeComposing && code !== 229
}

function TextInput({value,defaultValue='',onChange,onSearch,onKeyDown,onCompositionStart,
  onCompositionEnd,disabled,type='text',...rest}:InputProps) {
  const config = useConfig()
  const [text,write] = useControllableState(value,defaultValue,onChange)
  const composing = useRef(false)
  return <input {...rest} type={type} disabled={disabled ?? config.disabled} value={text}
    onChange={e=>write(e.currentTarget.value)}
    onCompositionStart={e=>{composing.current=true;onCompositionStart?.(e)}}
    onCompositionEnd={e=>{composing.current=false;onCompositionEnd?.(e)}}
    onKeyDown={e=>{
      onKeyDown?.(e)
      if (!onSearch || e.defaultPrevented) return
      if (searchKey(e.key,composing.current,e.nativeEvent.isComposing,e.nativeEvent.keyCode)) {
        e.preventDefault()
        onSearch(e.currentTarget.value)
      }
    }}/>
}

export type TextAreaProps = NativeTextProps<'textarea'> & TextValue & {maxHeight?:number}
const useMeasureText = typeof window === 'undefined' ? useEffect : useLayoutEffect
export function TextArea({value,defaultValue='',onChange,maxHeight=200,ref,style,disabled,...rest}:TextAreaProps) {
  const config = useConfig()
  const [text,write] = useControllableState(value,defaultValue,onChange)
  const node = useRef<HTMLTextAreaElement>(null)
  const attach = useMemo(()=>joinRefs(node,ref),[ref])
  useMeasureText(()=>{
    const el = node.current
    if (!el) return
    el.style.height = 'auto'
    const height = el.scrollHeight + el.offsetHeight-el.clientHeight
    el.style.height = Math.min(maxHeight,height)+'px'
    el.style.overflowY = height > maxHeight ? 'auto' : 'hidden'
  },[text,maxHeight])
  return <textarea {...rest} ref={attach} disabled={disabled ?? config.disabled}
    style={{...style,boxSizing:'border-box',maxHeight}} value={text}
    onChange={e=>write(e.currentTarget.value)}/>
}
export const Input = Object.assign(TextInput,{TextArea})
