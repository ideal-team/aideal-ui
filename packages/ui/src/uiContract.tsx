import {createRef} from 'react'
import {Button} from './Button.js'
import {Input} from './Input.js'
import {Switch} from './Switch.js'

const expected = {Button:'htmlType',Input:'value',Switch:'checked'} as const
export function auditControlExamples(rows:readonly {name:string,prop:string}[]) {
  const issues:string[] = [], seen = new Set<string>()
  for (const {name,prop} of rows) {
    if (!Object.hasOwn(expected,name)) { issues.push(name+' 缺少组件契约');continue }
    if (seen.has(name)) issues.push(name+' 示例重复')
    seen.add(name)
    const wanted = expected[name as keyof typeof expected]
    if (wanted !== prop) issues.push(name+'.'+prop+' 应改用 '+wanted)
  }
  for (const name of Object.keys(expected)) if (!seen.has(name)) issues.push(name+' 缺少示例')
  return issues
}

// 只在类型检查时使用，不挂载到应用。
function checkControlExamples() {
  const button = createRef<HTMLButtonElement>(), field = createRef<HTMLInputElement>()
  const toggle = createRef<HTMLButtonElement>()
  const samples = <div>
    <Button ref={button} htmlType="button">预览</Button>
    <Input ref={field} aria-label="备注" value="" onChange={text=>text.trim()}/>
    <Switch ref={toggle} label="通知" checked={false} onChange={checked=>!checked}/>
  </div>
  button.current?.focus()
  field.current?.focus()
  toggle.current?.focus()
  // @ts-expect-error Button 统一使用 loading
  const wrongButton = <Button busy>预览</Button>
  // @ts-expect-error Input 传字符串
  const wrongInput = <Input value={123}/>
  // @ts-expect-error Switch 传 checked
  const wrongSwitch = <Switch label="通知" value={true}/>
  // @ts-expect-error Input 不能接收按钮节点
  const wrongRef = <Input ref={button}/>
  return {samples,wrongButton,wrongInput,wrongSwitch,wrongRef}
}
