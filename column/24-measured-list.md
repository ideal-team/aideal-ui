# 24 · 虚拟列表里的长文本，怎样测量高度并保住阅读位置？

上一章有一个方便但严格的假设。每条日志高 32 像素。现在产品希望错误详情展开后可以换行，第三条记录前面有两条，第一条从 20 像素变成 60 像素。如果仍用 index × 20 定位，第二条会盖住第一条。如果只更新 top，用户正在读的第三条又会突然向下跳 40 像素。

这次给同一个 VirtualList 增加 measure 模式。已知等高的列表仍然走上篇公式，不创建高度数组。

## 建一个比数据长一格的数组

```ts
import { rowOffsets } from 'aideal-ui';

const offsets = rowOffsets([20, 80, 10]); // [0, 20, 100, 110]
console.log(offsets[2] - offsets[1]); // 80
```

offsets[i] 同时是第 i 行的顶边和前一行的底边。最后一个数等于内容总高。行高必须严格为正，这让整个数组严格递增。假设可视区域恰好是 [20, 100)，需要找到的只有第二行。

- 找左边界时，寻找首个大于 20 的位置，再减一，得到 1。
- 找右边界时，寻找首个大于等于 100 的位置，得到 2。结束下标仍然排除在外。

src/data/rowOffsets.ts 的 bound 用 strict 切换这两种比较。普通滚动只需二分查询，复杂度为 O(log n)。高度改变需要重建前缀和，耗时与空间都是 O(n)。假如大量行持续播放高度动画，这个选择的代价就会凸显。可以先记录每秒收到的测量批次数和计算耗时，再评估树状数组等增量方案。

## 把高度缓存绑定到业务键

[rc-virtual-list 对测量的处理](https://unpkg.com/rc-virtual-list@3.18.5/es/List.js) 给了我们两个可借鉴的点。未知行先用估算值，当前行实测改变时还要处理滚动补偿。在 AiDeal UI 中，itemHeight 表示测量前的估值。ResizeObserver 批量报告已挂载行的高度，按 itemKey 存入 Map。某条日志换了位置，实测高度仍能跟着记录走。键必须稳定且唯一。

```tsx
import { VirtualList } from 'aideal-ui';
import 'aideal-ui/style.css';

const logs = Array.from({ length: 1000 }, (_, id) => ({
  id, message: id % 5 ? '支付成功' : '等待上游响应。'.repeat(24),
}));
const keyOf = (row: typeof logs[number]) => row.id;
export default function LogViewer() {
  return <VirtualList data={logs} itemKey={keyOf}
    height={260} itemHeight={40} measure overscan={4} aria-label="异常记录">
    {row => <div style={{ padding: 8, lineHeight: '24px' }}>{row.id}　{row.message}</div>}
  </VirtualList>;
}
```

请在浏览器里缩窄窗口再恢复。已挂载的行会被重新测量。没有挂载的行仍然使用上一次测得的高度，滚到附近才能修正，因此远距离跳转是基于估值的近似定位。示例把内边距放在内容 div 上。外面的定位容器不应另外添加边框、内边距或外边距，否则 contentRect.height 与占用高度会不一致。

## 选一条锚点，再提交新坐标

旧偏移为 45 像素，每行高 20，首个可见下标为 2，用户读到它内部的第 5 像素。现在下标 0 的高度测得 60。新前缀和的第 2 项从 40 变为 80，所以新的目标滚动位置是 80 + 5 = 85。若锚点自身缩短，内部偏移还要限制在行内。

一次观察回调中的多条变化合并计算，避免每行都推动滚动条。目标位置先存入 ref。React 将新的占位区高度提交到 DOM 之后，回调 ref 才写入 scrollTop，避免浏览器按旧的最大高度截断。外层显式关闭原生 overflow-anchor，防止浏览器和组件分别补偿一次。

这个方案处理测量引起的位移，没有承诺插入历史消息后继续锁定原业务记录。可见区域同时发生重排时要单独设计按键找回锚点的策略。缺少 ResizeObserver 的宿主请使用等高模式或在应用层先提供兼容实现，错误估高可能让内容短暂重叠。

## 让测试能够捕获错误的滚动方向

```sh
pnpm test tests/data-measured.test.tsx tests/data-virtual.test.tsx
pnpm check
```

测试主动发送高度由 20 变为 60 的通知，断言第三行移至 80，而 scrollTop 同时变为 85。还会再次调用旧观察器，确认已释放的监听不会覆盖新结果。模拟观察器能验证数值和清理逻辑，不能替代真实浏览器中的宽度变化、字体加载与触摸滚动检查。

到这里，一维数据的业务身份、可见位置和高度已经分开了。接下来把目录树展开为可见序列，看看键盘导航和勾选联动为什么需要两份不同的数据视图。
