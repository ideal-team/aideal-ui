# 08 · Switch 从点击到确认，如何处理键盘、等待与失败

上一节的 Radio 允许用户先选班次，再提交整份排班表。“实时提醒”更常见的需求是，用户一打开开关，应用就发出修改请求。如果请求失败，界面不能继续显示“已开启”。我们用一次可控的失败练习这个流程。

## 选择在服务端确认后再移动滑块

下面用一个会延迟完成的函数代替服务端。先保留“模拟拒绝”，切换开关，观察焦点、状态文字与最终位置，再取消模拟拒绝试一次。

```tsx
import { useState } from 'react';
import { Switch } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Notification() {
  const [enabled, confirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deny, setDeny] = useState(true);
  const [message, announce] = useState('');
  async function save(next: boolean) {
    setBusy(true);
    announce('正在保存');
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      if (deny) throw new Error('审批拒绝');
      confirm(next);
      announce('已保存');
    } catch {
      announce('保存失败，保留上次设置');
    } finally {
      setBusy(false);
    }
  }
  return <>
    <label><input type="checkbox" checked={deny} disabled={busy}
      onChange={e => setDeny(e.currentTarget.checked)} />模拟拒绝</label>
    <Switch checked={enabled} loading={busy} onChange={save}
      checkedChildren="开" unCheckedChildren="关">实时提醒</Switch>
    <div role="status">{message}</div>
  </>;
}
```

当业务更看重即时反馈时，也可以先更新画面，失败时回滚。允许用户在旧请求返回前再次修改时，必须处理返回顺序。单独保存一个 previous 变量不够，较早的失败可能覆盖较新的成功。这个示例选择串行操作。loading 的作用范围是当前组件，仍然需要业务接口处理多端并发和超时后状态不明的问题。

## 为什么内部选了原生复选框

对照 [Ant Design 的 Switch](https://github.com/ant-design/ant-design/blob/5.24.5/components/switch/index.tsx) 与 [rc-switch 4.1.0](https://unpkg.com/rc-switch@4.1.0/es/index.js)。前者合并 loading 和 disabled，后者在 button 上声明 switch 角色、维护 aria-checked 并处理键盘。我们也在忙碌期间锁定操作，但选择 checkbox 作为宿主，通过 role="switch" 表达即时开关。好处是上一节的复位机制仍可用，提供 name 和 value 后可以参与原生表单提交，ref 也能直接访问 input。

这带来两个需要写进 API 文档的差异。

- 布尔状态使用 checked 或 defaultChecked。value 是原生表单值，不能拿来绑定开关。onChange 的第一个参数是下一个布尔值，第二个参数是原生宿主对应的 React change 事件。
- 未开启、禁用或 loading 的开关不进入 FormData。业务若要求提交显式 false，应当组装布尔字段。禁用原生输入还可能令焦点离开，异步结束后不要无条件夺回用户已经移走的焦点。

## 用键盘有四条路径，只应触发一次修改

打开 `src/controls/Switch.tsx`。空格交给浏览器处理。Enter 会在部分表单中触发提交，因此这里阻止默认操作，并转成对 input 的一次 click。左右方向键直接指向各自一端，重复指向当前状态无需再触发。RTL 通过逻辑方向和 CSS 的 inset-inline-start 同步翻转。若父级 onKeyDown 调用了 preventDefault，内部快捷键让出控制权。

[WAI-ARIA 开关模式](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) 强调切换前后名称应当不变。轨道里变化的“开”和“关”只提供视觉信息，故用 aria-hidden 隐藏。外侧固定文字“实时提醒”提供名称。只显示轨道的紧凑页面需要自行传 aria-label 或 aria-labelledby。

## 把反例留在测试里

```sh
pnpm test tests/controls-switch.test.tsx
pnpm check
```

把空格也加进内部快捷键，观察是否发生双重切换。再把 disabled 改为 false，确认 loading 仍然能拦住操作。最后用系统的减少动态效果偏好和高对比度模式检查滑块位置、焦点轮廓和忙碌标记。JSDOM 用例只覆盖事件及语义状态，实际颜色和动画要在浏览器验证。

这次给 Enter 绑定了明确动作。但用户用中文输入法输入收件人时，Enter 很可能只是确认候选字。下一篇把文本变化、清空和提交意图分成三个信号。
