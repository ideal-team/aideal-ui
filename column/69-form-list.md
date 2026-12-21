# 69 · 给订单加一组可移动的地址，FormList 如何把焦点留给正确的人

上一篇做了按提交回放的检查。现在收到一个需求，客户要把第二个送货地址提前，仓库人员会继续编辑刚被移到第一行的门牌号。合并前先给这个需求写一个可以复现的失败条件。拿到第二行输入框，点上移，再查第一行。它们的值相同就够了吗？如果 React 复用了原来的第一行节点，输入框里显示的文字可能正确，光标、输入法组合状态和行内子组件保存的本地状态却都留给了另一条地址。

## 从第 10 篇的数组约定出发

第 10 篇的 Form Store 订阅顶层字段。第 11 篇处理了提交快照、异步校验和重置，当时还没有动态列表。现在把 addresses 作为一个完整字段传给受控的 FormList。多个地址之间可以换位，但不必为此改变其他字段的存储方式。

```tsx
import { useRef, useState } from 'react';
import { Form, FormList, Input, useForm, useFormField } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Addresses() {
  const nextId = useRef(3);
  const [saved, setSaved] = useState('');
  const form = useForm({ addresses: [
    { id: 1, street: '胜利路' },
    { id: 2, street: '新港路' },
  ] });
  const field = useFormField(form, 'addresses');
  return <Form form={form}
    rules={{ addresses: rows => rows.length && rows.every(r => r.street.trim())
      ? undefined : '请至少填写一条地址，并补全所有空行' }}
    onFinish={data => setSaved(data.addresses.map(r => r.street).join(' → '))}>
    <FormList label="送货地址" value={field.value}
      onChange={field.setValue} error={field.error}
      create={() => ({ id: nextId.current++, street: '' })}>
      {({ item, index, inputId, update }) => <>
        <label htmlFor={inputId}>地址 {index + 1}</label>
        <Input id={inputId} value={item.street}
          onValueChange={street => update({ ...item, street })} />
      </>}
    </FormList>
    <button type="submit">保存路线</button>
    <button type="reset">重置草稿</button>
    <output>{saved}</output>
  </Form>;
}
```

先点第二行的上移，直接用键盘补上一个“北”字。保存后应显示“新港路北 → 胜利路”。再添加一条空地址并提交，组级校验应该失败，上一次保存的内容保持不变。重置只还原编辑中的数组。示例里的计数器适合固定的两条初值。对接后端时要确保临时编号与已有编号不会冲突，例如为本地草稿分配独立的字符串前缀。

## 不要让数组下标承担三份工作

对照 [Ant Design Form.List](https://unpkg.com/antd@5.24.5/es/form/FormList.d.ts) 和 [rc-field-form 的 List 实现](https://unpkg.com/rc-field-form@2.7.0/es/List.js)，能看到显示位置、稳定键和数组操作分开处理。AiDeal UI 也提供 Form.List 别名，这里显式约定每行有一个稳定 id，新增、上下移动和删除使用内置按钮，渲染函数中的 update 负责替换这一行的数据。

| 字段 | 交换两行后 | 用途 |
| --- | --- | --- |
| item.id | 跟随地址 | 识别业务记录，构造 React key |
| index | 随顺序重新计算 | 显示序号和当前操作位置 |
| inputId | 跟随仍在树中的行 | 连接 label 与真实输入框 |

id 允许有限数字和非空字符串，内部先加类型前缀再作为 key，数字 0 和字符串“0”不会相撞。重复 id 会直接报错。update 只能替换同一个 id 的对象。刻意更换身份应删除后再新增，这样 React 才能明确地销毁旧子树。每次新增都在点击时调用 create，渲染阶段不会消耗编号。

移动先浅拷贝数组，再在副本上移除和插入同一个对象。编辑则只替换目标位置。若直接在旧数组上调用 splice 并把同一引用交给 setFieldValue，第 10 篇的 Object.is 检查会跳过通知，旧快照也已被污染。当前实现每次编辑都会触发整个地址字段的订阅，并做一次线性遍历。适合短列表。它没有递归字段路径，也没有承诺上千行同时编辑的性能。

## 等父级确认后再移动焦点

组件知道期望的顺序，但决定接受与否的是父级。我们在发出 onChange 前记录目标键序列、目标位置和播报文字。下一次布局 effect 先消耗这条请求，只有实际键序列完全相同时才移动焦点。即使父组件拒绝变更，内部也会安排一次渲染，让旧请求到期。这样未来恰好出现相同顺序时，界面不会突然跳回列表。异步审批后才写回值的业务需要自行安排确认后的焦点。

新增后进入新行，移动后跟随被移动行，删除后优先进入下一行。若删除的是最后一行，则向前退一行。列表清空后回到添加按钮。每行优先寻找可用输入控件，没有时聚焦行本身。字段更新不触发这套逻辑，避免每次键入都打断原来的光标。按钮明确使用 type="button"，从第 3 篇开始防范的误提交在这里仍然适用。

## 怎样检查这次增量发布

```sh
pnpm test tests/controls-form-list.test.tsx
pnpm check
pnpm consumer
node scripts/history.mjs
```

第一条测试记录移动前的真实 DOM 节点，用引用相等检查它是否到了新位置。临时把 key 改成 index，文字仍可能对，节点断言却会失败。另一条用冻结的初始数组验证编辑、提交、重置。拒绝移动的测试还在后续渲染中补上相同顺序，检查旧播报没有复活。

新增组件还要更新 scripts/terms.json，确保官网和 AI 能搜到“动态表单”。构建时对照公开导出、类型和文章里的可运行示例，独立消费工程验证打包后的入口。最后一条命令应在提交后运行，查找文章第一次出现的版本。若要复验整章，可把清单里的编号传给 --replay。结构检查成功与实际重放仍然是两项不同结果。

这次增加了一个公开组件和一个静态成员。只用 Button 的项目会不会也带上整套动态表单代码？下一篇把问题交给实际打包产物。
