# 27 · 用 List 和 Timeline 描述订单历史，倒序时怎样保住阅读顺序

上一章的卡片里有个“查看历史”入口。现在把它接到两层数据上。外层列出订单，内层给出该订单的支付、拣货和发货记录。客服希望最近的进度在最前面，仓储团队希望按发生顺序追溯。两个视图会共用一份缓存。

## 一个会污染缓存的 reverse

```ts
const events = ['下单', '支付'];
const newestFirst = events.reverse();
console.log(events[0]); // 支付
```

在渲染函数里直接反转输入数组，会导致另一个消费者也拿到倒序结果。用 CSS 视觉反转虽然避免了原地修改，键盘和读屏器的阅读顺序又可能与屏幕不同。对照 [Ant Design 的 TimelineItemList](https://unpkg.com/antd@5.24.5/es/timeline/TimelineItemList.js)，我们先生成私有节点数组，追加可选的处理中节点，再按 reverse 参数调整真正的 DOM 顺序。

## 把历史嵌入订单列表

```tsx
import { List, Timeline } from 'aideal-ui';
import 'aideal-ui/style.css';

const orders = [
  { id: 'A', events: [
    { key: 'a1', label: <time dateTime="09:10">09:10</time>, children: '订单已创建' },
    { key: 'a2', label: <time dateTime="09:15">09:15</time>, children: '已支付' },
  ] },
  { id: 'B', events: [
    { key: 'b1', label: <time dateTime="10:20">10:20</time>, children: '订单已创建' },
  ] },
];
export default function History() {
  return <List id="history" aria-label="订单历史" dataSource={orders}
    rowKey={order => order.id} pagination={{ defaultPageSize: 1 }}
    renderItem={(order, index) => <>
      <h2>第 {index + 1} 笔 · {order.id}</h2>
      <Timeline items={order.events} aria-label={'订单 ' + order.id + ' 的事件'}
        pending={order.id === 'A' ? '等待发货' : '等待支付'} reverse />
    </>} />;
}
```

先确认 A 的时间线按等待发货、已支付、订单已创建排列。去掉 reverse 后，等待发货应该排在最后。Timeline 本身不会推断日期或跨时区排序。示例把时间格式化放在调用方，也便于应用提供完整日期与时区。自定义 dot 只承担装饰功能，告警内容应写进可读的 children。

## 列表的三个边界

参考 [Ant Design 的 List 入口](https://github.com/ant-design/ant-design/blob/5.24.5/components/list/index.tsx)，我们保留 dataSource、rowKey、renderItem、pagination 和 loadMore。这里固定使用 ul 与 li，renderItem 返回行内内容，调用方不再包一层 li。src/data/List.tsx 中的 index 是相对整个 dataSource 的下标。翻到示例的第二页应看到“第 2 笔”，业务身份则始终使用 B。

分页器复用前文的 pageRange。如果后端采用游标返回下一批记录，请直接追加 dataSource，把请求按钮作为 loadMore 传入，并在加载时由调用方禁用该按钮。组件禁止同时启用本地分页和 loadMore，避免用户刚追加成功却仍停留在被切片的第一页。

加载期间保留已有行，列表设置 aria-busy，状态文字放在列表外部，以免读屏器把“加载中”算成一条订单。只有加载结束且结果为空才显示 emptyText。请求失败需要单独的错误提示和重试逻辑，不能把网络错误映射成空数组后让用户误以为没有订单。

## 验收时同时看数据和 DOM

```sh
pnpm test tests/data-history.test.tsx
pnpm check
```

测试冻结时间线输入，执行正序和倒序切换，直接读取 listitem 的文本顺序。另一个用例验证从第二页拿到的仍是完整列表的下标。这里的本地分页会降低同时挂载的节点数量，但仍要求整个数据源已经到达客户端。连续滚动的长日志可以回到前面的 VirtualList 方案。

接下来在订单列表旁放置处理人头像和未读消息数。图片加载失败以及数字超过两位时，界面都需要有可靠的退路。
