# 23 · VirtualList 从一万条订单日志推导渲染窗口

上一章把选中状态和可见行解耦了。订单日志有类似问题。用户连续滚动，要看到同一个完整列表，我们却不想让浏览器同时维护一万个行节点。先约定每行高 32 像素、容器高 320 像素，从这个约束出发，滚动时可以直接计算要渲染的下标。

## 用半开区间分析露出一半的行

设一行高度为 h，可视区域从 y 到 y + H。行 i 的底边超过 y，且顶边严格小于 y + H，就需要显示。两个区间都设为左闭右开，得到以下边界。

```ts
const start = Math.floor(y / h);
const end = Math.ceil((y + H) / h); // 这个下标本身不渲染
```

y 为 0 时需要 10 行。y 为 1 时，第一行还剩 31 像素，最后多露出 1 像素，共 11 行。若写成 start + Math.ceil(H / h)，就会在滚动时出现一条细缝。src/data/VirtualList.tsx 里的 virtualRange 还会先把 y 限制在合法范围，再向两边额外扩展 overscan 行，最后裁剪到数组边界。

[rc-virtual-list 3.18.5 的 List 实现](https://unpkg.com/rc-virtual-list@3.18.5/es/List.js) 考虑了实测高度、缓冲区和数据突然缩短的情形。我们暂时把固定高度作为显式契约，窗口计算只需常数次算术运算。多出来的几个缓冲节点可以降低快速滚动时边界频繁进出的概率，不能保证任意慢设备都不会掉帧。

## 保留原生滚动条

```tsx
import { useRef } from 'react';
import { VirtualList, type VirtualListHandle } from 'aideal-ui';
import 'aideal-ui/style.css';

const logs = Array.from({ length: 10000 }, (_, i) => ({ id: i, text: '订单事件 ' + i }));
export default function LogViewer() {
  const list = useRef<VirtualListHandle>(null);
  return <>
    <button type="button" onClick={() => list.current?.scrollToIndex(5000, 'center')}>
      定位事件 5000
    </button>
    <VirtualList data={logs} itemKey={row => row.id} itemHeight={32}
      height={320} overscan={2} listRef={list} aria-label="订单日志">
      {row => <div style={{ lineHeight: '32px', whiteSpace: 'nowrap' }}>{row.text}</div>}
    </VirtualList>
  </>;
}
```

容器内有一块高 320000 像素的相对定位占位区。只为窗口内的行创建 DOM，行的 top 为 index × 32。用户拖动系统滚动条时，组件读取真实 scrollTop，没有接管触摸或滚轮事件。数据量再增加时要注意浏览器对布局高度有实现限制。通过分段加载缩短滚动范围，不能指望一块占位区支持任意规模的数据。

定位函数用行的顶部坐标减去对齐所需的偏移量。居中时偏移量为 (320 − 32) / 2，定位第 5000 号事件的目标位置就是 159856。目标超出首尾时向边界收敛。接口通过 listRef 暴露这项能力，业务代码无需依赖内部占位节点。

## 当用户停在一行的按钮上

如果滚轮将聚焦中的按钮滚出窗口，直接卸载这一行会丢失浏览器焦点。这里额外保留一行，直到焦点离开。这个办法解决的是滚动过程中原有节点的寿命，并不保证被删除、重新排序的记录能自动恢复焦点。像上一章的跨页选择一样，输入内容等需要保留的业务状态也应按键存放在组件外。

role=listitem 上的 aria-posinset 从 1 开始，aria-setsize 表示完整数据量。但屏幕阅读器、浏览器查找和打印仍然无法遍历尚未挂载的内容。对于较短数据集可使用 virtual={false} 渲染全量，也可以提供普通分页视图。关闭虚拟化仍遵守固定行高，长文本可能被裁剪。

## 用慢算法验证快算法

```sh
pnpm test tests/data-virtual.test.tsx
pnpm check
```

测试逐行计算区间交集，把结果与 virtualRange 比较，覆盖负滚动值、浮点位置、空集合和越界。实际浏览器中打开 Elements，定位到列表中段，按示例参数预期渲染 14 或 15 行，有焦点保护时再加最多 1 行。请把节点数量与真实帧率分开观察，jsdom 不能证明滚动流畅。

如果订单日志还要展示换行后的异常堆栈，每条记录的高度就不同了。下一篇把 index × 32 换成可校正的累计高度，再看顶部行变高时怎样保持阅读位置。
