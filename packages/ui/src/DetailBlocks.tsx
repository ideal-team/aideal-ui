import {useId,useState,type ReactNode} from 'react'
import {useConfig} from './config.js'

export type CardProps = {
  title?:ReactNode,children?:ReactNode,cover?:ReactNode,extra?:ReactNode,
  actions?:ReactNode,loading?:boolean,fallback?:ReactNode,variant?:'outlined'|'borderless'
}
export function Card({title,children,cover,extra,actions,loading=false,fallback,variant='outlined'}:CardProps) {
  const id = useId()
  const {locale} = useConfig()
  return <article aria-labelledby={title!=null?id:undefined} aria-busy={loading || undefined}
    style={{padding:'var(--ad-space, 8px)',border:variant==='outlined'?'1px solid currentColor':undefined}}>
    {(title!=null || extra!=null) && <header>{title!=null && <h2 id={id}>{title}</h2>}{!loading && extra}</header>}
    {loading ? (fallback ?? <p role="status">{locale.startsWith('zh')?'正在加载':'Loading'}</p>) :
      <>{cover}<div>{children}</div>{actions!=null && <footer>{actions}</footer>}</>}
  </article>
}

export type StatisticProps = {
  title:ReactNode,value:number|bigint,precision?:number,prefix?:ReactNode,suffix?:ReactNode,
  formatter?:(value:number|bigint)=>ReactNode
}
export function Statistic({title,value,precision,prefix,suffix,formatter}:StatisticProps) {
  const {locale} = useConfig()
  if (typeof value==='number' && !Number.isFinite(value)) throw new RangeError('统计值无效')
  if (precision!==undefined && (!Number.isInteger(precision) || precision<0 || precision>20)) {
    throw new RangeError('小数位数应为 0 到 20 的整数')
  }
  const formatted = formatter ? formatter(value) : new Intl.NumberFormat(locale,
    precision===undefined?{}:{minimumFractionDigits:precision,maximumFractionDigits:precision}).format(value)
  return <dl><dt>{title}</dt><dd>{prefix}{formatted}{suffix}</dd></dl>
}

export type ListProps<T> = {
  dataSource:readonly T[],rowKey:(row:T)=>string|number,renderItem:(row:T,index:number)=>ReactNode,
  emptyText?:ReactNode,loading?:boolean
}
export function List<T>({dataSource,rowKey,renderItem,emptyText,loading=false}:ListProps<T>) {
  const {locale} = useConfig()
  if (loading) return <p role="status">{locale.startsWith('zh')?'正在加载':'Loading'}</p>
  if (!dataSource.length) return <div>{emptyText ?? (locale.startsWith('zh')?'暂无记录':'No records')}</div>
  const seen = new Set<string>()
  return <ul>{dataSource.map((row,index)=>{
    const key = String(rowKey(row))
    if (seen.has(key)) throw new Error('列表键重复 '+key)
    seen.add(key)
    return <li key={key}>{renderItem(row,index)}</li>
  })}</ul>
}

export type CollapseItem = {key:string,label:ReactNode,children:ReactNode,disabled?:boolean}
type PanelKeys = string|readonly string[]
export type CollapseProps = {
  items:readonly CollapseItem[],activeKey?:PanelKeys,defaultActiveKey?:PanelKeys,
  onChange?:(next:string[])=>void,accordion?:boolean,destroyOnHidden?:boolean,disabled?:boolean
}
function openKeys(keys:PanelKeys) {return typeof keys==='string'?[keys]:[...new Set(keys)]}
export function togglePanelKeys(current:readonly string[],key:string,accordion:boolean) {
  if (current.includes(key)) return current.filter(x=>x!==key)
  return accordion?[key]:[...current,key]
}
export function Collapse({items,activeKey,defaultActiveKey=[],onChange,accordion=false,
  destroyOnHidden=false,disabled}:CollapseProps) {
  const id = useId(), config = useConfig()
  const [local,update] = useState(()=>openKeys(defaultActiveKey))
  const allowed = new Set(items.map(item=>item.key))
  if (allowed.size!==items.length) throw new Error('折叠项编号重复')
  const keys = openKeys(activeKey ?? local).filter(key=>allowed.has(key))
  const open = accordion ? keys.slice(0,1) : keys
  return <div>{items.map(item=>{
    const panel = id+'-'+encodeURIComponent(item.key)
    const visible = open.includes(item.key)
    return <div key={item.key}>
      <h3><button type="button" aria-controls={panel} aria-expanded={visible}
        disabled={item.disabled || (disabled ?? config.disabled)}
        onClick={()=>{
          const next = togglePanelKeys(open,item.key,accordion)
          if (activeKey===undefined) update(next)
          onChange?.(next)
        }}>{item.label}</button></h3>
      <div id={panel} hidden={!visible}>{visible || !destroyOnHidden ? item.children : null}</div>
    </div>
  })}</div>
}
