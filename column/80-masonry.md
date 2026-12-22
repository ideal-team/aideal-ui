# 80 · 图片加载以后卡片挤到了一起，Masonry 怎样重排又保留原来的焦点？

上篇的 Listy 能定位到第 8,501 条凭证。点开这一笔订单，还能看到送达照片、签收单和温度记录。横版照片和竖版长单混在一起，整行等高会留下大片空白。把这些卡片放进瀑布流，又出现两个容易遗漏的情况。图片下载完成后，一张卡片长高了。配送员正在编辑批注时，侧栏展开，原来的三列只剩两列。

## 用一次键盘操作看出重排有没有丢状态

下面给每张附件留一个独立的展开状态。先打开第一张的备注，观察后面的卡片。按一次 Tab，焦点应该来到第二张。来回切换单列和自适应，第一张仍应保持展开。把浏览器窗口收窄再拉宽，检查列号与焦点。

```tsx
import { useState } from 'react';
import { Button, Masonry } from 'aideal-ui';
import 'aideal-ui/style.css';

function Receipt({ title, note }: { title: string; note: string }) {
  const [open, toggle] = useState(false);
  return <div style={{border:'1px solid var(--ai-border)',borderRadius:10,padding:12}}>
    <strong>{title}</strong>
    <p>{note}</p>
    <Button aria-expanded={open} aria-label={title + '备注'}
      onClick={() => toggle(!open)}>{open ? '收起备注' : '查看备注'}</Button>
    {open && <p>签收人已核对封签。复核时请同时检查到货时间、仓库编号和现场照片，避免把同一配送点的不同批次混在一起。</p>}
  </div>;
}
const attachments = [
  ['A', '签收单', '客户已签收，等待财务复核。'],
  ['B', '交接照片', '东莞二号仓。'],
  ['C', '温度记录', '冷藏车出库 4 ℃，交接时 5 ℃，全程符合本单温控要求。'],
  ['D', '回执', '共三件。'],
  ['E', '封签', '原件与复印件各一份。'],
].map(([key, title, note]) => ({ key, data: { title, note } }));

export default function AttachmentWall() {
  const [single, change] = useState(false);
  const [layout, save] = useState('');
  return <div style={{display:'grid',gap:12,minWidth:0}}>
    <Button onClick={() => change(!single)}>{single ? '恢复自适应' : '切换单列'}</Button>
    <div>{layout || '等待测量'}</div>
    <Masonry aria-label="订单附件" items={attachments} fresh
      columns={single ? 1 : {xs:1, sm:2, md:3}} gutter={[12, 16]}
      itemRender={({data}) => data && <Receipt title={data.title} note={data.note} />}
      onLayoutChange={rows => save(rows.map(r => r.key + ' 在第 ' + (r.column + 1) + ' 列').join('，'))} />
  </div>;
}
```

对照 [Ant Design Masonry 文档](https://ant.design/components/masonry/) 和 [6.7.4 版公开类型](https://unpkg.com/antd@6.7.4/es/masonry/Masonry.d.ts)。items 按业务顺序传入，key 在当前列表内唯一。children 可以直接提供内容，缺省时调用 itemRender。column 从 0 开始，展示给用户时再加一。这个版本的断点按组件可用宽度计算，适合左右分栏的订单详情。即使窗口不动，拖动第 58 篇的 Splitter 也能改变列数。

## 从一张高度表变成每列一个落点

单列虚拟列表需要知道第 i 行之前累计了多少高度。多列排列则要知道每一列下一张卡片可以从哪里开始。参考[上游的定位算法](https://unpkg.com/antd@6.7.4/es/masonry/hooks/usePositions.js)，按输入顺序扫描，每次选择下一个落点最小的列。并列时选靠近行首的一列，指定了 column 的卡片优先进入指定列，列号超出当前范围时落在最后一列。

用两列、纵向间距 10 像素和四张不等高的卡片手算一次。表中的落点已经为下一张预留了间距。

| 卡片 | 高度 | 进入列 | 顶部 | 放入后的两个落点 |
| --- | ---: | ---: | ---: | --- |
| A | 120 | 0 | 0 | 130，0 |
| B | 60 | 1 | 0 | 130，70 |
| C | 40 | 1 | 70 | 130，120 |
| D | 70 | 1 | 120 | 130，200 |

容器高度取卡片底部的最大值 190。若直接取最大落点，末尾就多出 10 像素。现在把 B 的高度改为 70。放完 C 以后，两列的落点同为 130，D 应移到第 0 列。只让 C 和 D 向下平移会错过这个变化。实现会从头重算，时间开销与卡片数乘列数成正比。本组件挂载全部附件，几万条检索结果仍交给上篇的虚拟列表。

## 为什么所有卡片要共用一个父节点

假设先把记录分进三个数组，每个数组由一个列容器渲染。D 从第二列挪到第一列时，即使 key 叫 D，React 仍会在旧父节点下卸载它，又在新父节点下挂载一次。输入框与展开状态可能随之丢失。可以结合 [React 对状态保留位置的说明](https://react.dev/learn/preserving-and-resetting-state)复现这个问题。

src/extras/Masonry.tsx 保留唯一的内部容器，所有卡片都是它的直接子节点。每个节点的 key 包含值类型，数字 1 和字符串 "1" 可以并存。排版只写入 top、insetInlineStart 和宽度。视觉位置变化时，浏览顺序、键盘顺序以及业务数据的索引一致。使用固定列时尤其要注意，视觉上靠上的内容可能出现在 Tab 顺序的后面。阅读顺序有严格行列关系的单据仍适合使用表格。

## 先让文字按新宽度换行，再读取高度

容器宽度为 W，横向间距为 G，列数为 N。单张宽度是 `(W - (N - 1) × G) / N`。如果拿三列时测到的高度直接排两列，长备注的换行位置已经变了。组件分两次处理。先提交新宽度，等 DOM 完成换行，再读取每张卡片的实际高度。服务端和首次渲染先生成可阅读的单列网格。浏览器缺少 [ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver) 时保留普通网格，允许内容自然撑开。

图片 load 和 error 都在容器捕获阶段监听，避免漏掉内部图片。可以给 item.height 传入预计的最小高度，给图片写明宽高比例，减少加载前后的跳动。开关 fresh 默认关闭。示例中每张卡能独立展开，因此需要开启它，观察每张卡片的边框盒。第三方内容改变尺寸时也可以通过 ref.current?.refresh() 请求测量。

同一帧的多次通知合并成一次读取。测量结果相同就复用上一次状态。onLayoutChange 报告键与列号序列的变化，单纯把最后一张加高不会重复发送相同映射。卸载时断开观察、移除捕获监听并取消排队的动画帧。过期回调即使再次执行也要立即返回。

## 验收重排前后的同一张卡片

```sh
pnpm exec vitest run tests/extras-masonry.test.tsx tests/extras-masonry-ssr.test.tsx
pnpm build
pnpm demos
pnpm docs:build
```

测试分别模拟了图片成功、失败、子项尺寸变化、容器从 600 到 780 再到 310 像素、重复键与服务端渲染。比较 input 的 DOM 引用和实际焦点比只比较文字更有用。测试也检查了观察器数量，防止在严格模式下累积监听。

这次重排解决了卡片位置问题。新同事第一次进入订单页，还要有人告诉他先点哪里、下一步看什么。下一篇来做 Tour 漫游引导，看看目标滚出视口、被隐藏或尚未挂载时，引导层该如何处理。
