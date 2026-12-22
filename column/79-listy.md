# 79 · 上传后跳到第 8,501 条凭证，Listy 的分组为什么会让索引错位？

上一章把凭证送到服务器。回执中只有一串业务编号，界面上却要滚到这条记录，显示它所属的配送中心，还要允许继续向上浏览。假设有一万行、每组五千行，直接写 scrollTop = 8500 × 48，跳到的会是哪一条？

第 23 篇实现了等高窗口，第 24 篇引入了测量和锚点。今天增加一个面向业务数据的 Listy 入口，对照 [Ant Design Listy](https://ant.design/components/listy-cn/) 的 items、itemRender、rowKey、group 与滚动接口，保留已有 VirtualList 给需要直接控制渲染窗口的调用方使用。

## 用一万条凭证验证位置

```tsx
import { useRef } from 'react';
import { Listy, Button, Space, type ListyRef } from 'aideal-ui';
import 'aideal-ui/style.css';

const receipts = Array.from({ length: 10000 }, (_, i) => ({
  id: 'R-' + (i + 1),
  center: i < 5000 ? '广州' : '东莞',
}));
export default function ReceiptSearch() {
  const list = useRef<ListyRef>(null);
  return <>
    <Space wrap>
      <Button onClick={() => list.current?.scrollTo({ key: 'R-8501' })}>定位凭证 8501</Button>
      <Button onClick={() => list.current?.scrollTo({ groupKey: '东莞' })}>东莞首条</Button>
      <Button onClick={() => list.current?.scrollTo(0)}>返回开头</Button>
    </Space>
    <Listy ref={list} aria-label="签收凭证" items={receipts}
      height={240} rowKey="id" virtual sticky
      group={{key: row => row.center, title: (city, rows) => city + ' · ' + rows.length + ' 笔'}}
      itemRender={row => <span>{row.id}　已签收</span>} />
  </>;
}
```

点击定位，东莞组标题应当在第一行，下面是 R-8501。向上滚动可以看到前一条。再点击“东莞首条”，检查第一条记录是 R-5001。切回开头，确认不能看见东莞标题。浏览器元素面板中只保留窗口、预渲染行，以及必要的焦点行和吸顶标题。

## 业务键、原始下标和可见行号

先用一个三行反例。数组依次是广州 A、东莞 B、广州 C。如果分组按首次出现的顺序保留，显示顺序就变成广州标题、A、C、东莞标题、B。此时 itemRender 中 B 的原始下标是 1，渲染序列下标却是 4。数据发生变化后，按原始下标取 DOM 子节点的做法必然会错。

src/data/Listy.tsx 先将每条数据的下标放入以组键索引的 Map。随后逐组创建行，标题也作为一行进入序列。positions 按键查找渲染位置，indices 按原始下标查找，groups 只保留标题行的位置。渲染键同时包含行种类、值类型与原始值，防止标题和凭证同名，也避免数字 0 与字符串 "0" 相互覆盖。重复业务键直接报错，避免误定位。动态列表请提供稳定的 rowKey，缺少业务键时退回的数组位置不适合排序和插入。

给一万条数据分组仍然需要一次线性遍历。虚拟滚动主要减少挂载和排版的节点数，无法消除数据处理成本。频繁更新的页面可以稳定 items 和 group 引用，避免重复分组。

## 吸顶必须参与定位计算

在虚拟列表里，刚滚出窗口的标题可能已经被卸载，单独加 position: sticky 解决不了这个问题。VirtualList 现在按累计高度在标题下标中二分查找，额外保留当前标题。它的上边缘取滚动位置和“下一标题位置减本标题高度”的较小值，这样两个标题交接时就会互相推开。

回到开头的例子。R-8501 前面有 8,500 条数据和两条标题。若每行都高 48 像素，滚动到 (8500 + 2) × 48 会让目标行被标题盖住，所以顶部对齐时还要减去一个标题的高度。实际程序通过测量结果读取这个值。auto 对齐则先判断项目是否已完整露出，避免再次点击引发不必要的滚动。

没有开启 virtual 或没有传 height 时，列表按普通文档流渲染。普通列表不需要给每行假定高度。开启虚拟滚动后，itemHeight 给出初始估计，实际挂载的行由 ResizeObserver 校正。远距离定位时还没有看过的高度只能估算，不能保证第一次跳转就得到最终像素坐标。

## 验证边界

```sh
pnpm exec vitest run tests/data-listy.test.tsx tests/data-virtual.test.tsx
pnpm docs:build
pnpm e2e
```

测试先在服务端生成三条交错数据，检查顺序和原始索引，再验证一万行时的 DOM 数量上限、组间跳转、按键定位、列表缩短与空数组。这里的样式扩展仅提供 className，还没有实现上游所有语义化样式插槽。下一篇要把订单附件做成多列卡片。每张图片加载后高度不同，原来的单列高度表该怎么改？
