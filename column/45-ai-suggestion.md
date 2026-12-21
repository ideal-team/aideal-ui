# 45 · 一次回车只做一件事，给 Sender 接上 Prompts 和 Suggestion

上一篇在 Sender 里把用户的 onKeyDown 放在提交判断之前。今天用一个故障验证这行代码是否值得保留。在对话框输入斜杠，按方向键挑选“改写”，再按回车。预期是输入框填入模板。如果外层浮层和内层 textarea 各自监听回车，Sender 可能先把斜杠发送出去，候选框随后才收到冒泡事件。

解决这个顺序问题需要先区分两种意图。常驻提问模板可以移动焦点，所以 Prompts 用原生按钮。输入过程中的补全需要保留光标，所以 Suggestion 交给 Sender 一组事件处理器和无障碍属性。选中后只通知应用，发送仍然需要用户确认。

## 先做一个可操作的命令栏

```tsx
import { useRef, useState } from 'react';
import { Prompts, Sender, Suggestion } from 'aideal-ui';
import 'aideal-ui/style.css';

const commands = [
  { value: '请总结以下材料：', label: '摘要' },
  { value: '把这段话改得简洁：', label: '改写' },
];
export default function Commands() {
  const input = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState('');
  function pick(value: string) {
    setDraft(value);
    setOpen(false);
    input.current?.focus();
  }
  return <>
    <Prompts items={commands.map(c => ({ key: c.value, label: c.label }))}
      onItemClick={item => pick(item.key)} />
    <Suggestion items={commands} open={open}
      onOpenChange={setOpen} onSelect={pick}>
      {bindings => <Sender {...bindings} ref={input} value={draft}
        placeholder="输入 / 选择提问模板"
        onChange={next => { setDraft(next); setOpen(next === '/'); }}
        onSubmit={message => { setSent(message); setDraft(''); }} />}
    </Suggestion>
    <output>{sent}</output>
  </>;
}
```

键入斜杠，按一次向下键和回车。此时“改写”对应的提示语落在输入区，output 还是空的。再按回车，才会出现提交结果。模板会替换整个草稿，演示刻意只在草稿恰好是斜杠时打开列表。若产品允许行内命令，需要另存触发区间并按 selectionStart、selectionEnd 替换相应子串。

## 焦点留在输入区，候选项怎样被识别

参考 [Ant Design X Prompts](https://x.ant.design/components/prompts/) 的按钮语义与 [Suggestion](https://x.ant.design/components/suggestion/) 的子函数接口。后者支持级联选择。本篇把范围收在一个短列表，过滤、触发和选中后的文本变更由应用持有。

打开 `src/ai/Suggestion.tsx`，可以看到两个不同的标识体系。业务的 value 在同一列表中必须唯一且稳定，负责在重排后找回当前项。useId 为当前组件产生前缀，和渲染位置组成 DOM id。这样同页的两个编辑器可以使用完全一致的业务数据。React 的服务端渲染和客户端水合仍需相同的组件树结构。

输入框通过 aria-controls 指向 listbox，通过 aria-activedescendant 指向当前 option。方向键只更新活动值，DOM 焦点留在 textarea 上。选项通过 aria-selected 标出候选状态，焦点样式和活动样式分别绘制。列表关闭时必须撤掉两个引用，避免读屏软件得到已卸载的元素。可对照 [WAI-ARIA 的 textbox 定义](https://www.w3.org/TR/wai-aria-1.2/#textbox) 与 [Listbox 键盘指南](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) 复核。

## 三个容易丢失的事件

- 方向键先在可选项中循环，跳过 disabled。所有项都禁用时没有活动元素，回车仍被消费，避免意外提交占位文本。若 items 为空，列表关闭，Sender 恢复普通键盘行为。
- 鼠标按下会先于 click 触发焦点转移。选项在 mousedown 阶段阻止默认转移，避免 textarea 的 blur 先卸载列表。Tab 仍能离开输入区，Escape 可直接关闭列表。
- 组合输入期间候选窗优先。两个组件都检查输入法状态，补全逻辑不能假设 Sender 已经做过过滤。应用若覆盖了 bindings 中的事件，需要主动串联这两个处理器。

## 测试比对

```sh
pnpm exec vitest run tests/ai-suggestion.test.tsx
pnpm check
```

测试同时记录 onSelect、onSubmit 和 document.activeElement。临时去掉 Sender 的 defaultPrevented 检查，再执行第一个用例，就能看到第一次回车多出了一次发送。还要手动验证移动端软键盘、屏幕放大与读屏反馈。若改用远程建议，应把旧响应失效逻辑放在请求层。

下一篇把“身份与位置分开”的做法带到会话切换和引用来源上。
