# 43 · 让代码留在气泡里，给模型回复划一条渲染边界

假设在开发者助手里提问“怎样写一个图片标签”，答案刚好是 `<img src=x>`。用户希望看到一段标签示例。如果界面把它当成 HTML，浏览器却可能发出一条额外请求。再假设回复分两次到达，第一次只有围栏开头，第二次才补齐闭合标记。界面在等待时能否保留已经读到的半行代码？

沿用前文建立的 `cx`、样式入口和 Node 包检查，今天写三个可以分开导入的组件。Bubble 决定一条消息如何排版，Markdown 只识别受限的代码围栏，CodeBlock 保留代码的空白并提供操作入口。三个组件都能在服务端渲染，初始化时无需访问浏览器 API。

## 先看一次可复现的输入

把下面的例子放进已接入本地包的 React 页面。点击“补齐回复”，比较前后两次的代码块。

```tsx
import { useState } from 'react';
import { Bubble, Markdown } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Answer() {
  const [done, setDone] = useState(false);
  const fence = String.fromCharCode(96).repeat(3);
  const prefix = ['原样展示标签', fence + 'html', '<img src=x>'].join('\n');
  const reply = done ? [prefix, fence, '注意替换路径。'].join('\n') : prefix;
  return (
    <>
      <Bubble header="文档助手" loading={!done}
        content={<Markdown>{reply}</Markdown>} />
      <button type="button" onClick={() => setDone(true)}>补齐回复</button>
    </>
  );
}
```

在开发者工具里应当看到一个 `pre > code` 和一个文本节点。页面没有新增 img 元素。补齐以后，最后一句应回到代码块外，加载提示消失。

## 按职责拆掉一个过大的 contentRender

对照 [Ant Design X Bubble](https://x.ant.design/components/bubble/) 和 [CodeHighlighter](https://x.ant.design/components/code-highlighter/)，前者包含布局、打字、编辑等能力，后者支持语法高亮。AiDeal UI 先保留 placement、variant、header、footer、avatar 这些布局选项，把内容解释权交给调用方。内容可以是普通字符串、Markdown 或应用自己写的 React 节点。传入自定义节点意味着调用方也接管其渲染安全。

看 `src/ai/Bubble.tsx`。最外层是 article，按逻辑方向选择起点或终点。切换 placement 只改变 flex 布局，消息在 DOM 中的先后顺序不动。内容区的 `aria-busy` 描述更新状态，独立的 status 展示 loadingText，避免给整个持续变化的答案加直播区。读屏器的实际播报还应在目标系统上试听。长单词用 overflow-wrap 断开，代码保持原样，缩窄屏幕后可以用 Tab 聚焦代码区并横向滚动。这里尤其要检查 flex 子项的最小宽度，否则滚动条可能跑到整页上。

## 两个状态、一个缓冲区

参考 [CommonMark 围栏规则](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) 再收窄语法。约定起始行顶格写三个反引号，后面允许至多 32 个语言标识字符和尾部空白。结束行只允许三个反引号和尾部空白。波浪线围栏、缩进、行内样式、图片、链接和任意 HTML 都按文本展示。需要完整 Markdown 方言的项目应另选解析器，并单独检查链接和图像策略。

| 当前状态 | 读到的行 | 动作 |
| --- | --- | --- |
| 正文 | 开始围栏 | 输出已积累的正文，记住语言 |
| 代码 | 结束围栏 | 输出 CodeBlock，恢复正文 |
| 任意 | 其余行 | 按原序加入当前缓冲区 |
| 任意 | 输入结束 | 输出剩余内容，包括未闭合的代码 |

实现里 `language === undefined` 表示正文，空字符串表示无语言标注的代码。若改成 `if (!language)`，一个没有语言的围栏就会失去状态。输入先把 CRLF、单独 CR 和 LF 统一为行分隔，复制回调收到的是围栏内部按 LF 拼出的文本。应用提供 onCopyCode 才显示按钮，写剪贴板、处理拒绝和提示成功由应用负责。

每次解析都线性遍历当前字符串。把 n 个字符逐字追加并每次重算，累计工作量可接近平方级。长回答可以先用纯文本分批展示，到达完成事件再渲染一次 Markdown。后面的流式章节会用这个边界。

## 如何防止回归

```sh
pnpm exec vitest run tests/ai-bubble.test.tsx
pnpm check
```

测试对同一份输入做两次观察，客户端检查不存在 img、script、svg 和可点击链接，服务端检查字符串里保留转义后的标签。再用带空行、多个围栏、无语言标记且缺少结束行的回复检查复制参数。它们比单纯比较截图更容易发现危险的替换。

现在助手可以展示回复。下一篇回到用户按下回车的那一刻，处理中文选词、停止生成和文件重选。
