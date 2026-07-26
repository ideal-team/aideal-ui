# 56 · Mentions 的替换范围，从 @ 符号到光标，右侧文字怎么办

上一章的 ColorPicker 在确认时一次替换整个色值。现在换成客服备注“安排 @l 明天发货”。用户把光标放在 l 后面，希望选中小李。简单地从最后一个 @ 一直替换到字符串末尾，连“明天发货”都会被删掉。

## 让一个纯函数先回答能否展开

参考 [Ant Design Mentions](https://unpkg.com/antd@5.24.5/es/mentions/index.js) 的 prefix 和 options。本章用一个可配置前缀，只在文本开头或空白字符后触发。候选项的 value 是无空格、唯一的标识，label 用于展示和检索，二者可以不同。这个策略故意不把 alice@example.com 作为提及，也不在用户选中一段文本时抢走输入权。

```ts
import { findMention } from 'aideal-ui';

console.log(findMention('安排 @l 明天发货', 5, 5)); // { at: 3, query: 'l' }
console.log(findMention('🚚 ##AB', 7, 7, '##')); // { at: 3, query: 'AB' }
```

为什么卡车后面一个空格，前缀起点却是 3？文本框的 selectionStart 与字符串 slice 都按 UTF-16 码元计数。这里直接使用同一套坐标。若先展开字符串再数 Unicode 码点，表情之后的下标就可能和输入框不同。我们保留光标右侧全部文字，若第一个字符已为空格，就把它复用为分隔符。将光标放在已输入用户名的中间，右侧原有字符也会保留。产品若想替换完整用户名，需要再向右查找词尾。

## 用键盘完成一次选择

```tsx
import { Mentions } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Note() {
  return <Mentions aria-label="订单备注" name="comment" maxLength={120}
    defaultValue="安排 @l 明天发货"
    options={[{value:'lin',label:'小林'}, {value:'li',label:'小李'}]}
    onSelect={person => console.log('请求插入', person.value)} />;
}
```

把光标点到 l 的右边，按一次方向下键，再按 Enter。结果是“安排 @li 明天发货”，下一次输入从“明天”前面开始。textarea 始终保留 DOM 焦点，aria-activedescendant 指向当前候选。点击候选时，在 mousedown 阻止默认焦点转移，避免 blur 提前移除待点击的元素。Esc 关闭列表，Shift+Enter 保留换行能力。输入法组合期间暂停候选逻辑，防止用户确认拼音时选中第一个人。

## 受控值可能被拒绝

选择操作先记录期望文本和目标光标，再请求修改。父组件确认文本后，布局 effect 才执行 setSelectionRange。若父层拦截本次更新，待处理位置会被清除。onSelect 仅说明用户选择过一个建议，不能据此直接通知收件人。若要真正发送通知，业务需结合最终文本和账号权限核对目标。

候选列表会按当前关键字过滤，跳过禁用项，预留一个空格后检查 maxLength。服务端检索可以使用 onSearch，但需要调用方自行取消过期请求。这里的面板固定在文本框下方，适用于短备注。高度很大的富文本编辑器想跟随光标定位，需要单独测量行内坐标。

执行 pnpm test tests/extras-mentions.test.tsx。先检查邮箱、选区与表情下标，再验证替换、光标、输入法和最大长度。最后在浏览器里用真实中文输入法走一遍键盘操作。下一章把备注和发货凭证一起展示，看看加载失败的图片和自动移动的轮播会怎样影响阅读。
