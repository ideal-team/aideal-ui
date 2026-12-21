# 44 · 回车究竟归谁，Sender 的输入法、发送与附件队列

上一篇的 Bubble 能保留生成中的半条回答。现在把光标移到输入区，用中文输入法键入拼音，再按回车确认。如果直接监听 `event.key === 'Enter'` 就发请求，有机会把未完成的草稿送出去。另一个更难发现的故障发生在网络慢时，用户已经打了下一句，上一次请求完成的回调却把输入框清空了。

我们对照了 [Ant Design X Sender](https://x.ant.design/components/sender/) 中的 TextArea 键盘处理和 [Attachments](https://x.ant.design/components/attachments/) 的文件队列。本篇保留 enter、shiftEnter、loading 与取消入口，另外提供纯按钮提交模式。上传和请求交给应用，组件测试无需连接模型服务。

## 一次提交的判定顺序

打开 `src/ai/Sender.tsx`。这里有两条提交路径，键盘和原生按钮。两条路径最终都调用 send。它只把原值交给 onSubmit，空白判断用 trim，传出的代码缩进和换行照旧保留。

1. 先调用应用传入的 onKeyDown。若上层已经 preventDefault，保留它的判断。命令补全选中候选词时需要这一步。
2. 从 compositionstart 到 compositionend，用 ref 记录输入法是否仍接管键盘。失焦也重置，避免切换窗口后卡住。再看 nativeEvent.isComposing 和旧事件的 229 信号，给不同事件顺序留一个退路。229 只作兼容判断。
3. 仅拦截对应的组合键。默认 Enter 发送，Shift+Enter 换行。shiftEnter 模式交换两者，button 模式完全放行键盘。Ctrl、Meta、Alt 组合保留原行为。
4. 只有确实可以提交时才阻止默认换行。长按 Enter 的重复事件不会重复发送。快速双击是两个独立动作，应用发请求时应立即置 loading，服务端还应按请求标识去重。

只读时不能发送，生成中允许继续打字，停止按钮只触发 onCancel。父组件需要自己结束任务并关闭 loading。受控和非受控草稿提交后都会保留，什么时候清空由调用方决定。全局禁用和中英文文案来自前文的 ConfigProvider，局部 disabled 可以覆盖默认值。

## 用一次本地回显验证

```tsx
import { useState } from 'react';
import { Attachments, Bubble, Sender } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Draft() {
  const [text, setText] = useState('');
  const [sent, setSent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [warning, setWarning] = useState('');
  return <>
    {sent && <Bubble placement="end" content={sent} />}
    <Sender value={text} onChange={setText} header={
      <Attachments items={files} accept=".txt" maxCount={2} maxBytes={1024}
        onChange={next => { setFiles(next); setWarning(''); }}
        onReject={bad => setWarning(bad.map(b =>
          b.file.name + (b.reason === 'size' ? ' 超过 1 KiB' : ' 超过两份')
        ).join('、'))} />
    } footer={<span role="status">{warning}</span>}
      onSubmit={message => {
        setSent([message, ...files.map(f => f.name)].join('\n'));
        setText('');
        setFiles([]);
        setWarning('');
      }} />
  </>;
}
```

这段演示在本地接受消息的同步时刻清空输入，只显示文件名。换成真实服务时，可以把已提交内容存入消息列表，失败后给消息加“重试”。避免在异步 finally 里清空当前草稿，届时它可能已经属于下一次输入。

## 为什么选完文件立即清空 input

选择器的 FileList 是本次选择，items 是应用当前队列。先用 Array.from 保存 File 引用，再重置 input.value。否则删除 a.txt 后重新选择同一文件，浏览器可能认为值没有变化。我们按选择顺序先过滤单文件字节数，再检查含旧文件在内的总数量，超大的文件不占名额。允许同名文件，移除时按本次列表的位置区分。应用应提供 onReject 显示拒绝原因。

accept 仅提示选择器，maxBytes 是单文件上限，未设置总字节上限。接入上传服务时要在服务端另行检查文件格式、总量、权限和存储配额。这个组件不读取文件内容，也没有创建预览 URL。

## 把问题变成回归用例

```sh
pnpm exec vitest run tests/ai-sender.test.tsx
pnpm check
```

自动测试模拟选词、事件被上层接管、重复键、受控回滚、取消、禁用、重选和文件溢出。再在目标浏览器用真实输入法试一次，依次执行选词、换行、发送、撰写下一条和停止生成。合成键盘事件无法覆盖操作系统候选窗。

下一篇要让用户用键盘挑选建议，届时“先交给 onKeyDown”的次序会决定一次回车究竟是补全还是提交。
