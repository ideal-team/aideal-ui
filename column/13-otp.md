# 13 · InputOTP 该有几个输入框？从前导零、整段粘贴和移动端填写说起

上一篇给 InputNumber 设计了数值草稿。现在输入“001235”，这六位的顺序和长度才是业务内容，给它做加减运算没有意义。我们保留字符串，再做一个看似反常的选择，六位码只渲染一个 input。

## 先验证最容易遗漏的粘贴路径

```tsx
import { useState } from 'react';
import { InputOTP } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function CodeEntry() {
  const [code, edit] = useState('');
  return <>
    <label htmlFor="code">六位数字</label>
    <InputOTP id="code" length={6} value={code} onChange={edit}
      required aria-describedby="progress" />
    <span id="progress">已输入 {code.length} 位</span>
  </>;
}
```

点击输入框，粘贴测试字符串“00-12 35”，应该完整保留两位前导零。再选中中间两位，粘贴“987”。只有选区中的两个位置可以被改写，原有后缀保持不变。按一次 Backspace，进度应回到五位。

## 一个输入元素换来了什么

读 [Ant Design 的 Input.OTP](https://github.com/ant-design/ant-design/blob/5.24.5/components/input/OTP/index.tsx) 和 [单格输入逻辑](https://github.com/ant-design/ant-design/blob/5.24.5/components/input/OTP/OTPInput.tsx)。多个输入元素便于独立装饰每一格，代价是需要自己处理前后移动、删除、选区和批量粘贴。AiDeal UI 采用单个原生文本输入，留下一个 Tab 停靠点，让浏览器处理选区、方向键和删除。用等宽字体和字距强调单个字符，不提供逐格渲染插槽。

事件语义也有差别。此处 onChange 接收每次编辑后的完整字符串，onComplete 在一次不同的编辑提议填满所有位置时触发。清空一位再补齐，或替换已填满的部分内容，都会再次触发。onComplete 只说明形状满足要求，父组件仍可能拒绝写回。初始化、受控回填和重置都不应自动触发业务动作。

## 为什么有 maxLength 还要处理 paste

若把带分隔符的文本直接交给原生 maxLength，浏览器可能在组件清洗前先截断字符串。打开 `src/controls/InputOTP.tsx`，看输入框如何在粘贴事件内读取 selectionStart 和 selectionEnd。可插入数量等于总容量减去现有长度，再加上选区长度。先取出 ASCII 数字，按容量裁掉多余部分，再拼上保留的前缀与后缀。当没有可用数字时不覆盖选区。

我们只在下一次提交的字符串与预期一致时恢复光标，避免父组件拒绝编辑后把光标放到不存在的位置。若使用 formatMask 一类二次格式化方案，就必须另建显示位置到真实字符串位置的映射。这里 mask 使用原生 password 显示方式，值本身仍为字符串。

inputMode 提示数字键盘，autoComplete 提示一次性代码的填写场景，实际键盘与建议由系统决定。该版本只接收 ASCII 数字。外部受控值应事先满足同样的约束，显示时会清洗并裁剪，但组件不会替调用者回写。长度改变代表换了一次业务流程时，请同时清空值或更换组件 key。

```sh
pnpm test tests/controls-otp.test.tsx
pnpm check
```

自动化覆盖前导零、分隔符、全选区替换后的光标、短码校验和父层拒绝。移动端还要用测试数据在实体设备上检查键盘与整段填写。下一篇处理另一类“变化”和“完成”信号。用户拖动 Slider 时，预览可以实时更新，昂贵的查询应该等到操作完成。
