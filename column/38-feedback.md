# 38 · 同一个请求的两条通知，让旧计时器找不到新错误

接着上篇的撤销申请。点击确认，页面右上角显示“提交中”，一秒后后端返回“退款已结算”。如果之前的定时器按订单号删除通知，用户刚看到错误，整条消息就消失了。重现这个问题只需要两个标识和一个可控时钟。

## 先选对反馈位置

参考 [Alert](https://ant.design/components/alert/)、[Spin](https://ant.design/components/spin/)、[Result](https://ant.design/components/result/)、[Message](https://ant.design/components/message/)、[Notification](https://ant.design/components/notification/) 和 [App](https://ant.design/components/app/)。这里给出三个可操作的判断。

1. 用户必须回到字段修正数据，在字段旁边放 Alert。无法继续访问页面时使用 Result，提供明确的下一步。
2. 请求还没有完成，Spin 暴露 aria-busy 并保留原有内容。它本身不会禁用按钮，需要业务代码处理并发。
3. 只是一次操作回执，放入 App 的通知队列。message 是短文本入口，notification 可以附加详细说明。错误默认不自动消失，关键的恢复指引仍要放在页面里，避免被容量上限淘汰。

```tsx
import { App, Button } from 'aideal-ui';
function Save() {
  const { message, notification } = App.useApp();
  function demo() {
    message('提交中', { key: 'refund/7', duration: 2 });
    notification({key: 'refund/7', type: 'error', message: '已结算',
      description: '请在订单明细中核对实际状态'});
  }
  return <Button onClick={demo}>模拟冲突</Button>;
}
export default function Page() {
  return <App maxCount={3}><Save /></App>;
}
```

## 业务键和显示实例为何要分开

key 标识哪条业务消息可以被替换。id 标识本次实际挂载的通知。每次插入先分配 id，再通过函数式更新移除同 key 的旧实例，最后插入新对象并裁剪队尾。把计数器递增放在更新函数之外，避免 React 重试纯更新时再次产生副作用。maxCount 默认为 5，执行一次线性筛选足够。两个没有传 key 的提示彼此独立。

Notification 的计时器只按自己的 id 关闭，不按业务键删除。替换触发卸载，清理函数取消定时器。即使旧关闭回调已经进入任务队列，按旧 id 删除也不会碰到新提示。App 通过上下文提供命令，避免多个应用根或不同服务端渲染请求共享模块级可变数组。宿主实际挂载在 App 处，想在原生模态框内显示消息时，应把局部宿主放进框内。

## 用假时钟让时间成为输入

跑 pnpm test tests/feedback.test.tsx。测试先创建一秒消息，立即用同键错误替换，推进两秒，期望错误仍在且只出现一次。第二个用例让关闭按钮获得焦点，经过原定时长，再失焦。这一版在悬停或聚焦结束后重新给予完整阅读时间。它没有计算暂停之前的剩余时间，因而测试必须与产品约定一致。

下一篇把反馈中的标题、状态标签和辅助图标拆出来，看看哪些文字可以截断，哪些信息必须保留在可访问名称里。
