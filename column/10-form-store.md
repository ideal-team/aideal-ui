# 10 · 每输入一个字都重画整张表？用字段订阅与快照实现 Form Store

上一篇把收件人、搜索词和备注放在一个页面。只有两个输入框时，用 useState 足够。现在把备注换成昂贵的 Markdown 预览，再加上异步校验。用户只改一个收件人，预览是否应该重新计算？先用一个能失败的测试把成本量出来，再决定值放在哪里。

## 把表单拆成一个实例和多个订阅者

```tsx
import { useForm, useFormField, Input, type FormStore } from 'aideal-ui';
type Draft = { to: string; note: string };

function Field({ form, name }: { form: FormStore<Draft>; name: keyof Draft }) {
  const { value, error, setValue } = useFormField(form, name);
  return <label>{name}
    <Input value={value} onValueChange={setValue} aria-invalid={!!error} />
    {error}
  </label>;
}
export default function Demo() {
  const form = useForm<Draft>({ to: '', note: '周一见' });
  return <>
    <Field name="to" form={form} />
    <Field name="note" form={form} />
    <button onClick={() => form.validateFields({
      to: value => value.trim() ? undefined : '请输入收件人',
    })}>检查</button>
    <button onClick={form.resetFields}>恢复</button>
  </>;
}
```

示例中每个 Field 各自订阅，外层 Demo 只创建一次实例。如果把两个 useFormField 都放入 Demo，任何一个值变化都会触发 Demo 重新执行。切分订阅点和切分组件是同一件事的两面。

测试用两个计数器记录函数组件被调用的次数，挂载后连续写入两次相同的收件人。普通测试模式下，两列计数应为 2 和 1，分别包含各自的首次渲染。开发环境的 StrictMode 可能重复调用组件，请比较改动前后的增量，不能把这组数字当成生产性能跑分。

## React 怎样知道哪一份快照变了

[rc-field-form 2.7.0 的 useForm](https://unpkg.com/rc-field-form@2.7.0/es/useForm.js) 中可以找到字段注册、更新通知和异步校验的实现。它支持嵌套字段路径与依赖项。我们的首版只处理初始化时给出的顶层字符串键，便于把数据流完整走一遍。动态列表先作为一个不可变数组字段更新。

`src/controls/formStore.ts` 将初始对象浅复制并冻结。setFieldValue 使用 Object.is 跳过无变化的写入，再生成一份新的顶层对象。值相同的字段仍保留原来的对象引用。每个字段都有自己的监听集合，卸载时取消订阅，空集合及时移除。通知前先收集待调用函数，避免监听者在执行过程中删除自己导致遍历行为不稳定。

React 通过 [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) 分别读取字段值和错误文本。读取时若每次返回新建的 { value, error }，即使内容相同，引用也会持续变化。我们把组合对象的创建放在 Hook 最外层，快照本身只返回存储中的值。服务端与客户端必须以相同数据初始化，不能跨请求复用同一份表单。

有两项明确的代价。第一，写入一个字段仍需要浅复制 n 个键，优化集中在渲染路径。第二，冻结只保护最外层，数组和对象必须通过新引用更新，原地修改会污染初值，连 resetFields 也无法找回原内容。

## 谁能把异步校验结果写回去

假设“晓明”校验要 300 毫秒，“晓明2”只要 30 毫秒。慢请求最后返回“重名”，它已经不再对应当前页面。我们用一个 AbortController 表示一次校验，改值、重置或开始新校验时让旧实例失效。校验器可以把第三个参数 signal 传给 fetch，减少无效请求。即使服务端忽略取消，写回前的身份检查仍会拦住过期结果。

| 返回状态 | 调用方该做什么 |
| --- | --- |
| valid | 使用本次校验对应的 values 快照 |
| invalid | 展示 errors，保留编辑内容 |
| stale | 丢弃旧结果，不提交 |

规则返回非空字符串表示校验失败，抛错表示校验过程本身出错。跨字段规则会读取整份快照，例如确认密码对比原密码。我们没有依赖图，所以任何字段改变都会清掉上一次的整组错误，下一次验证重新计算。这会暂时隐藏无关错误，适用于按提交触发校验的表单。未来若要按输入实时校验，就需要明确依赖关系或保留独立校验版本。

```sh
pnpm test tests/controls-store.test.tsx
pnpm check
```

测试用一个可手动完成的 Promise 控制返回顺序，不依赖计时器。先提交旧值，再完成新值校验，最后才返回旧错误。还要验证真正的网络异常会继续向上传递。下一篇将这三种结果接上原生 Form，把标签、错误说明和重复提交处理放进实际页面。
