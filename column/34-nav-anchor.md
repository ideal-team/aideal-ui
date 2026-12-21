# 34 · 目录总是选错最后一节？用 Anchor 和 Affix 统一滚动坐标

上一篇用 Menu 选择页面、用 Collapse 管理面板。现在审核员在同一张长表单里从“退款详情”滚动到“审计记录”。后者只有两行文字，到了页面底部，标题仍然距离顶部 180 像素。若目录只高亮越过页头的标题，最后一节永远不会成为当前项。

本章把长文目录分为三个问题。目录本身怎样留在视野内？点击链接后正文停在哪里？用户手动滚动时，怎样推断他正在看哪一节？

## 先用原生链接验证跳转

```tsx
import { useRef } from 'react';
import { Anchor, Affix, type AnchorItem } from 'aideal-ui';
import 'aideal-ui/style.css';

const items: AnchorItem[] = [
  { href: '#order-summary', title: '退款详情' },
  { href: '#order-audit', title: '审计记录' },
];

export default function Audit() {
  const area = useRef<HTMLDivElement>(null);
  return <div ref={area} style={{
    display:'grid', gridTemplateColumns:'120px minmax(0, 1fr)',
    height:280, overflow:'auto', border:'4px solid #b9c6db',
  }}>
    <Affix offsetTop={12}>
      <Anchor items={items} targetOffset={20} getContainer={() => area.current} />
    </Affix>
    <article>
      <h2 id="order-summary" style={{scrollMarginTop:20}}>退款详情</h2>
      {Array.from({length:18}, (_,i) => <p key={i}>商品记录 {i+1}</p>)}
      <h2 id="order-audit" style={{scrollMarginTop:20}}>审计记录</h2>
      <p>09:17 已核对收款账户</p>
    </article>
  </div>;
}
```

点“审计记录”，再往上滚动一点观察标记。复制链接或用浏览器后退，页面仍有原生片段地址。若应用使用 hash 路由，需要先解决路由和页内标识共享地址片段的问题。这个版本将定位交给原生链接和 scroll-margin-top；targetOffset 负责判定当前项，单独改变它不会改变浏览器的跳转落点。

## 为什么有三个距离

对照 [Ant Design Anchor](https://github.com/ant-design/ant-design/blob/6.7.4/components/anchor/Anchor.tsx) 的目标测量与滚动处理，以及 [Affix](https://github.com/ant-design/ant-design/blob/6.7.4/components/affix/index.tsx) 的占位与定位方案。AiDeal UI 做了一个较窄的选择。Affix 只用原生 sticky，offsetTop 代表目录上边缘与最近滚动容器的距离，提供 offsetBottom 时用底边作为约束。它仍然占据正常文档流的位置。若需要跨越父容器、固定到远处的另一块滚动区，这个方案就不够了。

另外两个距离属于正文。假设容器边框顶部在视口 y=100 的位置，边框宽 4，标题位于 y=124。两次 getBoundingClientRect 都基于视口。标题相对滚动区域内沿的坐标是 124 − 100 − 4 = 20。漏减 clientTop 就会得到 24，恰好错过目标线。若 targetOffset 是 20，同时把目标的 scroll-margin-top 设为 20，点击后两者就能对上。

## 选出最后一个已经过线的标题

每次测量跳过不存在、不可布局、位于其他容器中的标题。在小于等于目标线加一像素的候选中取纵坐标最大的一个，数组顺序不必等同视觉顺序。只有内容确实可以滚动，并且 scrollTop + clientHeight 距 scrollHeight 不足或等于一像素时，才允许从全部有效标题中取最靠下的一项。这条规则覆盖结尾过短的情况，也意味着目录目标应覆盖正文结尾，超长页脚会让最后一项保持选中。

每次测量遍历 n 个目标，成本与 n 成正比。src/navigation/scrollFrame.ts 把一次屏幕刷新前的多个 scroll 通知汇成一次读取。滚动、窗口变化与观察目标尺寸变化共用同一个队列。卸载时移除监听、断开观察器、取消待执行任务。只在 href 改变时通知 onChange，避免同一节里每滚动一像素就更新页面状态。固定高度容器内单张图片加载造成的布局变化可能不会改变容器自身尺寸，依赖这种场景的应用应主动刷新 items，或继续观察正文尺寸。

## 用人工几何把边界固定下来

```sh
pnpm exec vitest run tests/nav-anchor.test.tsx
pnpm check
```

让测试容器高 100，总内容高 500，滚动到 399。第二个标题仍在目标线下方，当前标记必须切到审计记录。去掉触底分支就能复现开头的问题。测试同时检查一次帧回调、卸载取消和服务端链接。真实浏览器还需要验证 sticky 是否被祖先 overflow 限制，以及键盘是否能沿片段链接到达正文。

看完审计记录，用户希望一次回到顶部。下一篇复用同一套滚动采样逻辑，并处理悬浮按钮隐藏后的焦点去向。
