# 09 · 做一个懂中文输入法的 Input，再给 TextArea 加上自适应高度

上篇 Switch 遇到 Enter 就执行切换。把这条规则搬到收件人输入框，用户输入拼音后敲回车，候选字还没选完，邀请可能已经发出。另一个常见问题是，在输入组合期间暂停所有更新，结果受控输入框被旧值反复覆盖。我们需要把编辑过程和提交意图区分开。

## 把输入法当成会话

```tsx
import { useState } from 'react';
import { Input, TextArea } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Draft() {
  const [recipient, edit] = useState('');
  const [search, submit] = useState('');
  return <>
    <label htmlFor="to">收件人</label>
    <Input id="to" value={recipient} onValueChange={edit}
      allowClear clearLabel="清空收件人" maxLength={40} showCount
      onPressEnter={event => {
        event.preventDefault();
        submit(event.currentTarget.value.trim());
      }} />
    <output>已确认的搜索词为 {search}</output>
    <label htmlFor="note">备注</label>
    <TextArea id="note" autoSize={{ minRows: 2, maxRows: 5 }} />
  </>;
}
```

切到中文输入法，分别试试回车确认候选、再次按回车搜索和长按回车。备注区应该正常换行。调用方没有禁用默认动作时，onPressEnter 不接管原生提交或换行。若整个页面是表单，务必把最终提交集中在 form 的 onSubmit，避免两个地方各发一遍请求。

## 三条回调各管一件事

对照 [rc-input 1.7.3](https://unpkg.com/rc-input@1.7.3/es/Input.js) 中的组合状态、按键锁和清空逻辑。我们的共享 Hook 位于 `src/controls/Input.tsx`，Input 和 TextArea 使用不同的宿主类型，共用同一套事件处理。

| API | 用途 | 点击清空按钮时 |
| --- | --- | --- |
| onChange | 读取真实的 React 输入事件 | 不伪造输入事件 |
| onValueChange | 将字符串写回受控状态 | 请求空字符串 |
| onClear | 记录清空操作 | 通知一次 |

受控输入启用 allowClear 时，请绑定 onValueChange 更新值。只监听 onChange 会让清空请求没有接收者。清空按钮有自己的可访问名称，type 为 button，操作后把焦点送回输入框。它与输入元素是相邻的交互控件，所以示例使用 htmlFor 和 id 关联外部标签，避免同一个 label 包住两个控件。

输入过程中的拼音也可以进入 onValueChange，受控父组件应立即写回。onPressEnter 还要通过几个条件。compositionstart 到 compositionend 之间的按键跳过，原生 isComposing 为真的按键跳过，兼容性信号 keyCode 229 也跳过。按键自动重复和调用方已取消的事件同样不触发。失焦时清空组合标记，防止下一次输入被旧状态锁住。键码只是补充判断，不同输入法、移动键盘和浏览器的事件顺序仍需真机覆盖。

字符限制采用浏览器原生 maxLength，计数与字符串 length 一致。输入“林😀”时显示 3，因为表情占两个 UTF-16 码元。若业务按人眼看到的字形簇计数，需一并改变计数和限制策略，还要避免在组合过程中截断字符串。

## 文本域为什么变高后缩不回去

阅读 [Ant Design 的 TextArea](https://github.com/ant-design/ant-design/blob/5.24.5/components/input/TextArea.tsx) 和 [rc-textarea 的高度测量](https://unpkg.com/rc-textarea@1.9.0/es/calculateNodeHeight.js)。后者复制一份影响高度的样式到隐藏节点测量。我们用更受限的样式合同换取简单实现。边框和内边距都放在外层，textarea 本身使用明确的行高，测量时暂时把高度归零并去掉滚动条，再读 scrollHeight。若直接在旧高度上读，删除文本时会把原来撑开的空间也算进去。

当行高 20 像素、范围 2 至 4 行、测得内容 91 像素时，最终高度为 80 像素，纵向滚动打开。换行也受容器宽度影响，ResizeObserver 只在宽度变化时重新测量，以免自身改变高度又引发循环。该实现没有单独监听 Web 字体替换。外部样式若给内部 textarea 添加 padding、border 或 normal 行高，计算条件就不再成立。

```sh
pnpm test tests/controls-input.test.tsx
pnpm check
```

测试用固定的尺寸数据验证上下界和关闭自动高度后的清理。它不能替代真实排版，请在浏览器里试一次容器变窄、删除多行文本以及焦点保留。现在每个字段都能单独编辑了。下一篇要解决一个更大的问题，输入收件人时，如何避免整页字段同时重新渲染？
