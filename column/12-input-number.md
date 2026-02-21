# 12 · InputNumber 里为什么要同时存一个字符串和一个数字

上篇介绍的 Form Store 按字段类型提交数据。现在给订单加一个可空的调整金额。先输入负号，再输入 1 和小数点。若每次按键都把输入交给 Number，负号会变成 NaN，1. 会变成 1，光标右侧的点突然消失。结果用户永远输不完 -1.25。

## 把编辑与确认分开

```tsx
import { useState } from 'react';
import { InputNumber } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Adjustment() {
  const [amount, save] = useState<number | null>(null);
  return <>
    <label htmlFor="adjust">调整金额</label>
    <InputNumber id="adjust" min={-20} max={20} step={0.1}
      precision={2} value={amount} onChange={save} />
    <output>{amount ?? '未设置'}</output>
  </>;
}
```

输入 -1.246，先别离开输入框，观察 output。再按回车，输出变为 -1.25。清空后失焦变回 null，输入 0 则表示确切的零。若在 Form.Item 中使用，传入 control、value 和 onChange={setValue} 即可。程序直接调用 form.requestSubmit() 时不一定有失焦，不能假定未提交的草稿已经进入 store。必须以每次编辑文本为准的业务，应在 onDraftChange 里单独记录并验证它。

[Ant Design 的 InputNumber](https://github.com/ant-design/ant-design/blob/5.24.5/components/input-number/index.tsx) 把数值逻辑委托给 rc-input-number，支持更丰富的格式化和字符串模式。我们的首版明确限定为有限 JavaScript number、十进制小数点和可空值，避免在金额示例里暗示已经解决货币精度。

## 从三个失败输入反推解析规则

在 `src/controls/InputNumber.tsx` 中找到 parse。原生 text 输入保留草稿，用 inputMode 提示移动键盘，role 与 aria-valuenow 描述已经接受的值。失焦或回车时有三条路径。

| 草稿 | 解析结果 | 提交策略 |
| --- | --- | --- |
| 空串 | null | 清空业务值 |
| -、1e、12元 | undefined | 丢弃无效草稿，恢复原值 |
| .5、-1.、20.89 | 有限数字 | 舍入，再限制范围 |

这里刻意不用 parseFloat，因为它会接受“12元”前面的 12。对于需要高亮错误而不允许回退的表单，可以直接用上一节的 Input 绑定原始字符串，把错误交给规则系统。输入期间服务器推送的新受控值也可能取代旧草稿，因此 draft 中还记录了起始值。

## 加减按钮有一条隐藏的事件顺序

鼠标按下加号可能先令输入框失焦，触发第一次提交，然后 click 又做一次步进。按钮在 mousedown 时阻止默认焦点转移，点击后把焦点留给输入框。方向键使用相同的 commit 函数，Escape 丢弃草稿。键盘上下键与按钮执行同一操作，辅助按钮不额外占用 Tab 顺序。

precision 表示本次编辑提交时采用的最大小数位数，范围 0 到 12。先 toFixed 再转回数字可以减轻 0.1 + 0.2 的显示尾差，但二进制小数进入舍入前就可能出现误差。账务计算请用最小货币单位整数或专门的十进制定点方案。步长应与精度兼容，0.001 在两位精度下可能不产生变化。父组件应保证给定初值与范围有效，单独缩小 max 不会自动改写已经接受的历史值。

```sh
pnpm test tests/controls-number.test.tsx
pnpm check
```

测试覆盖未完成文本、父组件拒绝修改、边界步进、清空和重置。再试一个看似也由数字组成的值“001235”。转成数值会永久丢失开头的零。下一篇用验证码讨论怎样保留每一位字符。
