# 39 · 一串相同的“关闭”，让图标和标签说清自己会移除什么

上篇的通知只有一个关闭入口。换成七个筛选标签，每个后面都有一个叉号。用户按 Tab，连续听到七次“关闭”，怎么知道哪一个会取消退款过滤？这个问题在设计稿里很难发现，测试却能精确复现。

## 把文案所有权交给最接近动作的组件

参考 [Ant Design 的 Icon](https://ant.design/components/icon/)、[Typography](https://ant.design/components/typography/) 和 [Tag](https://ant.design/components/tag/)。我们只提供 SVG 容器，业务以路径作为 children 传入，避免把完整图标集带进应用。没有 label 的图标按装饰处理，带有 label 才进入可访问性树。已有文字的按钮不需要再把相同的词念一次。图标单独作为图片传达含义时，例如一组监控图例，就需要提供名称。

```tsx
import { useState } from 'react';
import { Icon, Space, Tag, Typography } from 'aideal-ui';

export default function Filters() {
  const [filters, set] = useState(['退款', '超期']);
  return <>
    <Typography.Title level={2}>已选条件</Typography.Title>
    <Space wrap>{filters.map(name =>
      <Tag key={name} color="primary"
        icon={<Icon><circle cx="12" cy="12" r="6" /></Icon>}
        onClose={() => set(list => list.filter(x => x !== name))}>
        {name}
      </Tag>
    )}</Space>
  </>;
}
```

当 children 是简单字符串时，Tag 可以推导“移除退款”。当内容是多层 JSX，组件无法从对象推导可读文案，此时应提供 closeLabel。原生按钮设置 type="button"，避免在表单里误触提交。onClose 报告一次意图，列表数据由父层维护。如果移除需要审批，父层可以继续展示等待中的标签。

## 文本省略的两种成本

Typography.Title 的 level 影响文档标题层级，字号交给 CSS。Paragraph 的 rows 仅用 CSS 限制行数，源文本仍然完整，复制和读屏的结果可能与屏幕看到的行数不同。它适合卡片摘要。订单金额、错误修复步骤和确认承诺必须完整展示。段落中若含链接，裁剪后可能产生看不见的焦点，所以把操作放在摘要外面。Link 与第三章链接模式相同，禁用后移除 href，保留 link 角色。

执行 pnpm test tests/text.test.tsx。把移除按钮的 aria-label 改成“关闭”，按名称定位的断言立即失败。再把 SVG 从装饰模式改成默认 role="img"，图像数量就会多一个。测试没有比较快照，它检验的是辅助技术能否区分内容和动作。

标签可以换行，日志和宽表格却常常需要保留单行结构。下一篇把超出容器的内容交给原生滚动机制，顺便处理滚动到底多次请求同一页的问题。
