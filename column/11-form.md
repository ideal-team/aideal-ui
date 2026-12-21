# 11 · 表单何时算提交成功？让 Form.Item、错误提示和异步保存真正协作

上一篇 Form Store 的校验结果有 valid、invalid、stale 三种。只有第一种值得交给业务保存，而保存动作本身也可能失败。这一篇给收件人表单加一个真实的提交入口，允许用户用键盘提交、改正错误并重新尝试。

## 先把输入值和契约接起来

```tsx
import { useState } from 'react';
import { Form, Input, Switch, useForm } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Invite() {
  const form = useForm({ to: '', notify: true });
  const [saved, show] = useState('');
  return (
    <Form form={form}
      rules={{ to: text => text.trim() ? undefined : '请填写收件人' }}
      onFinish={async values => {
        await new Promise(resolve => setTimeout(resolve, 300));
        show('已保存 ' + values.to);
      }}>
      <Form.Item form={form} name="to" label="收件人" hint="可填姓名" required>
        {({ control, value, setValue }) =>
          <Input {...control} value={value} onValueChange={setValue} allowClear />}
      </Form.Item>
      <Form.Item form={form} name="notify" label="实时提醒">
        {({ control, value, setValue }) =>
          <Switch {...control} checked={value} onChange={setValue} />}
      </Form.Item>
      <button type="submit">保存</button>
      <button type="reset">重置</button>
      <output>{saved}</output>
    </Form>
  );
}
```

先留空提交，收件人下方会出现错误。输入姓名后用回车保存，再连续点击保存，等待中的请求只应启动一次。重置会恢复草稿，output 仍显示上次成功保存的记录。将来对接真实接口时，需要区分本地编辑状态与服务端已经接受的版本。

## 为什么显式传 form 和绑定函数

读 [Ant Design 5.24.5 的 Form.Item](https://github.com/ant-design/ant-design/blob/5.24.5/components/form/FormItem/index.tsx)，可以看到字段 ID、事件合并、子元素属性注入和无障碍描述。自动注入能缩短常见表单，但自定义控件未必使用 value 和 onChange。上篇的 Switch 要绑定 checked，Input 的清空则需要走 onValueChange。

这里用 render prop 把适配点留给调用者。Form.Item 从 form 推断整份数据，再根据 name 收窄 value 的类型。把 notify 的值传给 Input.value 就会出现类型错误。外层 Form 也提供实例身份检查，防止页面上同时存在两个表单时提交了另一份草稿。实际代价是每个字段要显式传 form。首版没有封装数组路径和动态 Form.List，数组需要独立编辑器。

control 中提供 id、name 与关联属性，必须传到可标注的真实输入元素。hint 和当前错误都进入 aria-describedby，错误存在时增加 aria-invalid 和 role="alert"。required 负责标签上的标记和可访问语义，实际必填判断请写进 rules。Form 默认 noValidate，避免浏览器先拦住提交而让自定义规则无法运行。需要原生校验时显式给 Form 设置 noValidate={false}，并把 required 等约束传到原生控件。

## 为什么提交锁不用一个布尔 state 就结束

[Ant Design Form](https://github.com/ant-design/ant-design/blob/5.24.5/components/form/Form.tsx) 提供 onFinish 和 onFinishFailed。AiDeal UI 的 onFinish 接收通过规则的那份快照，onFinishFailed 接收字段错误映射，执行异常进入 onError 并显示通用失败提示。规则若返回 stale，页面保持当前输入，不给用户显示已经过期的错误。

`src/controls/Form.tsx` 中有两份不同的信号。ref 在第一次提交的同步入口拿到一个唯一对象，同一轮事件中的第二次提交读到它就返回。busy 负责向页面暴露 aria-busy。锁要一直保持到业务保存返回，因此 onFinish 必须返回代表整个写操作的 Promise。只在函数里调用 fetch 却不 return 或 await，会让锁提前释放。

替换 form 或卸载时会让旧提交令牌失效，并请求停止未结束的校验。若规则完全忽略 AbortSignal 而且一直不返回，提交会一直等待，网络规则需要自己的超时。重置也无法撤销已经发到服务端的写入。生产接口要按业务语义提供幂等键，并在结果未知时允许用户查询状态。

```sh
pnpm test tests/controls-form.test.tsx
pnpm check
```

测试分别检查读屏描述、同一轮同步提交、保存中重新提交、异常解锁、阻止重置和校验期间改值。接下来把一栏改成金额。“-”和“1.”都是合理的编辑过程，却不一定是可以提交的数字。下一篇将为它们保留独立草稿。
