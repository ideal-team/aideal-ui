# 05 · 谁说了算？给交互组件设计一份可验证的状态契约

把“允许邮件通知”和“保存”用上一节的 Flex 排成一行，视觉上事情就做完了。试着把它接到一个需要管理员审批的系统。用户勾选后，父组件发请求，服务端拒绝授权。此时选框能自己打勾吗？如果列表里有四十个权限项，不能让每位维护者各猜一次。

我们从一个能运行的原生选框开始。先不换外观，把状态的所有权和事件时序讲清楚。下一节会用它实现复选框组，随后把同一规则应用到单选、开关和文本输入。

## 用拒绝操作定义受控模式

把下面组件放入已有 React 页面。先点选框，再点“批准”。只在第二次操作后才应看到对勾。

```tsx
import { useState } from 'react';
import { useControllableState } from 'aideal-ui';

export default function Permission() {
  const [approved, approve] = useState(false);
  const [pending, ask] = useState<boolean | null>(null);
  const [checked, request] = useControllableState<boolean>({
    value: approved, defaultValue: false, onChange: ask,
  });
  return (
    <div>
      <label>
        <input type="checkbox" checked={checked}
          onChange={event => request(event.currentTarget.checked)} />
        允许邮件通知
      </label>
      <button type="button" disabled={pending === null}
        onClick={() => { if (pending !== null) approve(pending); ask(null); }}>
        批准
      </button>
    </div>
  );
}
```

删去 `value: approved` 再点一次，选框立即更新。两种模式都能通知调用方，区别在于谁有权写回画面。这里的 onChange 表达一次修改请求。业务若要记录真实的授权结果，应该在审批成功之后记录，不能对着这个回调记账。

## 为什么不用布尔判断

读一下 [rc-util 5.44.4 的 useMergedState](https://unpkg.com/rc-util@5.44.4/es/hooks/useMergedState.js)。它用 undefined 区分缺省值，能让 0、空串和 false 成为合法受控值。AiDeal UI 沿用这条规则，并保留 null 表示显式清空。具体组件可以进一步限制类型，比如选框只接收布尔值。

打开 `src/controls/useControllableState.ts`。类型参数排除 undefined，调用方必须交代一个 defaultValue。对数组或对象请传入不可变快照，比较使用 Object.is。直接对已有数组执行 push 再把它传回，引用不会变，初始值也会被污染。

## 在一次 React 批处理中请求三次

假设内部起点是 0，一个事件连续调用 request(1)、request(1)、request(2)。只比较本轮渲染闭包里的 local，会捕获三次 0，产生一次重复通知，还会错报最后一次的旧值。

| 步骤 | 非受控比较基线 | 应收到的通知 |
| --- | --- | --- |
| 第一次请求 1 | 0 | (1, 0) |
| 第二次请求 1 | 1 | 无 |
| 请求 2 | 1 | (2, 1) |
| reset() | 回到初始值 0 | 无 |

所以渲染读 state，事件处理器用 pending.current 记下已接受但尚未渲染的值。只在非受控请求里修改这个 ref。受控模式下父组件没有批准时，下一次点击依然有权请求同一个新值。这个差别会直接影响重试按钮。

rc-util 在布局更新阶段比较变化。我们的请求回调同步执行，方便事件处理器当场读取意图，也意味着同一批中间值依然会被观察到。不要把副作用放进 React 的函数式更新器。这里使用 `setLocal(() => next)` 只是为了完整保存 T，哪怕 T 自身就是一个函数，也不会调用它。

## 重置和切换模式的边界

首次挂载记录的 defaultValue 定义重置基线。后续父组件换默认值，不应静默覆盖用户已经编辑的内容。切换到另一条业务记录时可以改变 key 重新挂载。受控模式下 reset() 由父组件接管，内部不写入。暂时传入受控值再撤销，会回到先前那份本地值。异步加载期间不要用 undefined 代表“数据还在路上”，应显示加载态或明确给出空值。

```sh
pnpm test tests/controls-state.test.tsx
pnpm check
```

在测试里尝试把 pending.current 的比较改成 local，观察连续调用的断言如何失败。再把判断改成 value 的真假，看看 0 和 null 的用例。第三个测试检查函数值不会被当成更新器执行。到这里还没有接管原生表单的 reset 事件。下一节会处理浏览器自己也会改写 checked 的情况。
