# 46 · 一次重排就串了会话，Conversations 与 Sources 的身份设计

上篇补全列表用 value 记录候选项，用渲染位置生成本页 DOM 引用。历史会话有一个更严格的约束。假如两条对话都叫“周报”，用户打开第二条时，第一条又收到一份新回复，排序就变了。此时选中索引会把人带到另一个会话。引用列表反过来，正文里的“见第 2 条”要求原有顺序稳定，即便第 1 条链接失效也不能随意删掉。

参考 [Ant Design X Conversations](https://x.ant.design/components/conversations/) 的 activeKey 和 [Sources](https://x.ant.design/components/sources/) 的展开控制。我们先实现一列会话和一组可收起的引用。会话分组、右键菜单和引用预览都留在当前范围之外。

## 从一次手动重排观察状态

```tsx
import { useState } from 'react';
import { Bubble, Conversations, Sources } from 'aideal-ui';
import 'aideal-ui/style.css';

const rows = [
  { key: 'q1', label: '周报', text: '正在查阅 React 文档', url: 'https://react.dev/' },
  { key: 'q2', label: '周报', text: '等待团队复核', url: '/internal/brief' },
];
export default function History() {
  const [key, choose] = useState('q2');
  const [reverse, reorder] = useState(false);
  const current = rows.find(row => row.key === key);
  return <>
    <button type="button" onClick={() => reorder(!reverse)}>切换排序</button>
    <Conversations items={reverse ? [...rows].reverse() : rows}
      activeKey={key} onActiveChange={choose} />
    {current && <Bubble content={current.text} footer={
      <Sources key={key} allowedHosts={['react.dev']}
        items={[{ key: 'ref-1', title: '相关材料', url: current.url }]} />
    } />}
  </>;
}
```

先折叠“相关材料”，再切换排序。会话 q2 应随排序移动，回复和折叠状态都保持。点另一条会话，引用默认展开。这里 Sources 上的 React key 用于重建这一组引用，和决定选择的 activeKey 是两个不同的机制。真实产品最好在相同标题旁补时间或摘要，方便读者区分。

## 外部状态优先，丢失时让应用决定

在 `src/ai/Conversations.tsx` 中，activeKey 缺省才读内部状态。defaultActiveKey 只初始化一次。点击当前项不再次派发，禁用项交给原生 button，当前项用 aria-current 标识。受控时组件仅发出 onActiveChange，父层完全可以先弹出“有未保存内容”的确认框。

删除当前项后没有匹配的 key，组件不会自动打开相邻对话。由应用选择空态、跳转新对话，或恢复此前活动项。请求结果也应存回发起时的会话 key，不能在异步回调里读取“此刻正在查看的会话”作为写入目标。

## 来源标题和实际目的地分别展示

Markdown 那一篇让链接语法保留为文本。引入 Sources 后，应用要显式传入结构化来源。单纯比对字符串前缀会让 `https://docs.example.com.fake.org` 混进来。我们按以下次序处理。

1. 用不带 base 的 URL 构造器解析，解析失败时把该项保留为纯文字。相对路径因此不会沿用宿主页面地址。
2. 只接收 HTTPS 且不带用户名或密码的地址。配置 allowedHosts 后按规范化的 [URL.host](https://developer.mozilla.org/en-US/docs/Web/API/URL/host) 精确匹配，非默认端口也是它的一部分。空数组拒绝所有跳转，省略配置则允许所有满足上一步的地址。
3. 链接文案同时显示原始标题和真实主机，设置 noopener 与 noreferrer。被拒绝的链接仍然占一行，保持正文的引用编号。

主机规则只能约束初始目标。它无法保证站点内容可信，也不会检查后续重定向。若上游数据来自检索服务，更稳妥的做法是只把模型返回的引用标识映射到本次请求已有的文档清单。

## 验证

```sh
pnpm exec vitest run tests/ai-conversations.test.tsx
pnpm check
```

测试覆盖重排、删除、受控拒绝、折叠状态，以及混入相似域名、端口、凭据和非法协议后的链接数量。到这里一条完整回复有了归属和出处。下一篇把一条回复切成任意大小的字节块，看看什么时候才算收到一条完整事件。
