import {Component,type ErrorInfo,type Key,type ReactNode} from 'react'
import {useConfig} from './config.js'

export type AlertProps = {
  type?:'info'|'warning'|'error'|'success',message:ReactNode,description?:ReactNode,onClose?:()=>void
}
export function Alert({type='info',message,description,onClose}:AlertProps) {
  const {locale} = useConfig()
  return <div className="ad-alert" data-type={type}>
    <div role={type==='error'?'alert':'status'}>
      <div>{message}</div>{description!=null && <div>{description}</div>}
    </div>
    {onClose && <button type="button" onClick={onClose}>
      {locale.startsWith('zh')?'关闭提示':'Dismiss alert'}
    </button>}
  </div>
}

export type EmptyProps = {description?:ReactNode,image?:ReactNode,children?:ReactNode}
export function Empty({description,image,children}:EmptyProps) {
  const {locale} = useConfig()
  return <div className="ad-empty">
    {image!=null && <div aria-hidden="true">{image}</div>}
    <div role="status">{description ?? (locale.startsWith('zh')?'暂无记录':'No records')}</div>
    {children}
  </div>
}

export type SpinProps = {spinning?:boolean,tip?:string,children?:ReactNode}
export function Spin({spinning=true,tip,children}:SpinProps) {
  const {locale} = useConfig()
  const label = tip ?? (locale.startsWith('zh')?'正在加载':'Loading')
  return <div className="ad-spin">
    <div role="status">{spinning && <><progress aria-hidden="true"/>{label}</>}</div>
    <div aria-busy={spinning}>{children}</div>
  </div>
}

export type ErrorBoundaryProps = {
  children:ReactNode,fallback:(error:unknown,reset:()=>void)=>ReactNode,
  onError?:(error:unknown,info:ErrorInfo)=>void,resetKey?:Key
}
type Recovery = {failed:false,error?:undefined}|{failed:true,error:unknown}
export class ErrorBoundary extends Component<ErrorBoundaryProps,Recovery> {
  state:Recovery = {failed:false}
  static getDerivedStateFromError(error:unknown):Recovery {
    return {failed:true,error}
  }
  componentDidCatch(error:unknown,info:ErrorInfo) {
    this.props.onError?.(error,info)
  }
  componentDidUpdate(previous:ErrorBoundaryProps) {
    if (this.state.failed && !Object.is(previous.resetKey,this.props.resetKey)) this.reset()
  }
  private reset = ()=>this.setState({failed:false,error:undefined})
  render() {
    return this.state.failed ? this.props.fallback(this.state.error,this.reset) : this.props.children
  }
}
