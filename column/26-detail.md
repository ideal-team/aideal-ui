# 26 · Card 和 Descriptions，给订单详情设计一套不会丢掉零值的布局

从上一章的目录中找到订单后，用户打开右侧详情面板。面板只有 360 像素宽，浏览器窗口却有 1440 像素。若跟着视口断点排三列，每个字段只剩一百来个像素。另一个故障更加隐蔽。折扣金额为 0，界面却显示一条横线，让人误以为服务端漏传了数据。

这次用 Card 负责一整块内容的标题与操作，Descriptions 负责字段的名称、值和占位。让两者分别应对不同的故障。

## 先把面板拉窄

```tsx
import { Card, Descriptions } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function OrderPanel() {
  return <div style={{ width: 'min(100%, 360px)' }}>
    <Card title={<h2>订单详情</h2>} extra={<a href="#history">查看历史</a>}
      actions={<button type="button" onClick={() => window.print()}>打印</button>}>
      <Descriptions column={3} layout="vertical" bordered items={[
        { key: 'id', label: '订单号', children: '20261221-0000328' },
        { key: 'coupon', label: '折扣金额', children: 0 },
        { key: 'agent', label: '处理人', children: null },
        { key: 'note', label: '备注', children: '需要纸质发票', span: 'full' },
      ]} />
    </Card>
    <h2 id="history">订单历史</h2>
  </div>;
}
```

在默认字号下，窄面板应该只有一列。把 360 改成 900，且保证父布局足够宽，前三项回到同一行，备注独占第二行。整个过程不需要组件读取 window 或维护 resize 状态。

## 数据缺失和数值为零是两种状态

Descriptions 的 children ?? placeholder 只为 null 和 undefined 使用占位符。对账场景中写 children || placeholder 会误伤 0 和空字符串。若数据源用布尔值表达状态，请显式格式化为“已核销”或“未核销”，React 不会把布尔值直接渲染为可读文本。标签和值分别进入 dt 与 dd，用 dl 组织整组名称和值。

[Ant Design 的 useRow](https://unpkg.com/antd@5.24.5/es/descriptions/hooks/useRow.js) 在 JavaScript 中按列数处理跨度，还会调整最后一项以补足行宽。我们把普通换行交给 CSS Grid。span 可以是正整数或 full，后者占据一整行。当前行剩余空间不足时项目移到下一行，前一行可能留白。这一取舍保留了原始顺序，也不会因为自动填洞而让视觉位置偏离 DOM 阅读顺序。

## 为什么观察容器？

detail.css 在外围元素上建立 inline-size 容器。子元素 dl 使用 --ai-desc-columns，单项使用 --ai-desc-span。容器宽度不超过 32rem 时把模板改为单列，**同时把子项 grid-column 恢复成 auto**。只改模板会让原来的 span 3 创造额外的隐式列。支持容器查询的浏览器中，这个规则同样适用于弹窗、侧栏与分屏。对于较旧环境，已知永远很窄的区域可以直接指定 column={1}。

## Card 如何决定自己的职责？

对照 [Ant Design 的 Card 源码](https://github.com/ant-design/ant-design/blob/5.24.5/components/card/Card.tsx)，保留 title、extra、cover、actions 和 body 等常见位置。AiDeal UI 选择 article 作为独立详情的外层，通过 useId 关联标题。标题层级取决于所在页面，因此由调用者传入 h2 或其他适当的节点。显式传 aria-label 会优先采用业务名称，避免同页几个标题都叫“订单详情”。

切换 loading 时，组件用 fallback 替换正文并移除底部操作，避免用户对旧记录继续点退款。标题区保持可用，适合放刷新或帮助链接。正文会被卸载，含有未提交编辑内容的卡片应该把草稿保存在卡片外层。组件无法替业务层判断旧请求是否应该丢弃。

## 自动化和浏览器分别验证什么

```sh
pnpm test tests/data-detail.test.tsx
pnpm check
```

测试核对零值、缺省值、语义名称、加载状态和无效列数。再在浏览器里拖动面板，检查备注没有撑出新列、长订单号可以换行。下一篇会把“查看历史”下面的空区域补上，用 List 展示记录，用 Timeline 解释每笔订单经历了什么。
