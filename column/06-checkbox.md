# 06 · Checkbox 的第三种外观、两份提交结果和一次表单重置

上篇把“请求改变”和“接受改变”分开了。现在把审批场景扩大到两个渠道。勾选邮件时，“全选”显示一条横线。用户再按重置，应当恢复最初的选择。这看起来只有三个框，却牵涉到 DOM 属性、React 的值和浏览器最终提交的表单数据。

## 先实现可以复现问题的页面

```tsx
import { useState } from 'react';
import { Checkbox } from 'aideal-ui';
import 'aideal-ui/style.css';

const channels = ['邮件', '短信'];
export default function Preferences() {
  const [picked, pick] = useState<string[]>(['邮件']);
  return (
    <form onReset={() => pick(['邮件'])}>
      <Checkbox checked={picked.length === channels.length}
        indeterminate={picked.length > 0 && picked.length < channels.length}
        onCheckedChange={all => pick(all ? channels : [])}>
        全选
      </Checkbox>
      <Checkbox.Group name="channel" legend="通知方式"
        options={channels} value={picked} onChange={pick} />
      <button type="reset">重置</button>
    </form>
  );
}
```

这里所有选项始终可选、可见，长度比较才成立。如果短信被禁用，先将“允许批量操作的集合”与“当前选择”求交集，批量操作也只修改前者。否则用户单击全选会意外更改一个不能单独修改的权限。

## 横线为什么会在点击后消失

对照 [Ant Design 5.24.5 Checkbox](https://github.com/ant-design/ant-design/blob/5.24.5/components/checkbox/Checkbox.tsx) 和 [HTML 复选框说明](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/indeterminate)。indeterminate 是 DOM 上的布尔属性，不能靠服务端输出同名 HTML 属性还原。实际提交仍由 checked 决定。示例中的全选框未设置 name，本身不参与提交。

在 `src/controls/Checkbox.tsx` 中，我们保留原生 input 和包裹它的 label。使用 ref 在挂载后、客户端绘制前写入 indeterminate。服务端初始 HTML 还没有这条横线，需要等待水合。另一个容易漏掉的细节是，点击框时浏览器主动清空 indeterminate。如果父组件拒绝请求，属性没有改变，依赖它的 Effect 不会再跑。因此事件入口也要写回当前值。随后若父组件接受修改，下一次提交会再同步新值。

对单个框，checked 决定是否选中，value 只决定原生提交内容。需要事件对象就用 onChange，直接绑定布尔值用 onCheckedChange，两者同时绑定时不要重复修改业务状态。

## 为什么同一组会有两份正确结果

[Ant Design 的 Group](https://github.com/ant-design/ant-design/blob/5.24.5/components/checkbox/Group.tsx) 会登记挂载项，筛掉没有登记的值，再按 options 排序。这很适合“只处理当前页”。AiDeal UI 这版采用 options 驱动，明确保留暂时不可见的 ID，便于跨页选择。它不提供任意嵌套的子项注册能力。

试着把 defaultValue 设置为 [9, 2]，options 只有 0、2、3，其中 2 已禁用。用户勾选 0 后会得到这样的结果。

| 观察点 | 结果 | 原因 |
| --- | --- | --- |
| Group.onChange | [9, 2, 0] | 保留旧顺序，新选项追加，数字类型不变 |
| FormData.getAll('channel') | ['0'] | 9 没有对应节点，2 已禁用，原生值为字符串 |

提交跨页业务时使用第一份结果，并让服务端重新核验权限。原生提交时则按第二份结果设计接口。选项值必须唯一且能稳定序列化，避免在同一组中混用数字 0 和字符串 '0'。每次渲染只构建一次 Set，在 n 个候选和 k 个选中值下，平均查询成本合计约为 O(n + k)。每次修改仍要复制选中集合，大列表还需要单独评估渲染成本。

## 重置要等浏览器先动手

上篇的 reset 函数只改 React 状态。原生表单重置还会恢复 DOM 的默认值，而且不会逐个触发 change。一个受控值如果恰好没变化，React 可能连下一次渲染都不会发生。

打开 `src/controls/field.ts`。useFieldRef 在控件所属的树中捕获 reset，通过 node.form 匹配目标，这样写在表单外、使用 form 属性关联的选框也能参与。它把恢复操作放进微任务，给其他监听器留出 preventDefault 的机会。卸载时移除监听，执行时再次确认节点仍然存在。非受控组回到最初的值，受控控件恢复父组件提供的值。若要重置整份受控业务数据，仍需像例子那样在父层处理。

```sh
pnpm test tests/controls-checkbox.test.tsx
pnpm check
```

其中一条测试先取消一次外部表单重置，再执行真正的重置。去掉 defaultPrevented 判断就能复现用户取消却丢失选择的问题。这个方案按控件注册监听，适合普通表单。处理上千个选项时应先测量挂载与重置成本，再决定是否在组级集中处理。

下一篇把多选改成单选。需要处理的第一个问题恰好与 name 有关。两组单选不小心用了同一个名字，浏览器会跨组取消选中。
