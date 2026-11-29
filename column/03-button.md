# 03 · Button 的两个时钟，怎样延迟动画又防止重复提交

上一章在预览里用原生按钮读到了 disabled。现在把它换成结算按钮。一次提交耗时 80 毫秒，希望转圈图标别一闪而过。设计稿规定等待 200 毫秒再显示。若直接用显示状态控制 disabled，用户在第 100 毫秒可以再次提交。一次视觉优化就产生了重复订单的窗口。

## 先固定语义

对照 [Ant Design Button](https://ant.design/components/button-cn/) 的类型、颜色、变体与延迟加载用法，我们把视觉和行为分开。type 表达常用外观，htmlType 才传给原生 button，缺省为 button。href 的存在让底层变为 a。代码用不同的原生属性构造联合类型，再用重载把 ref 和事件目标绑定到相应元素。这能让编辑器在写 href 时提示 target，也能让类型检查拒绝同时传入 htmlType。

| 输入 | 决策 |
| --- | --- |
| type="primary" | 主色、实心 |
| type="primary" variant="text" | 主色、文字 |
| danger color="primary" | 显式 color 优先 |
| disabled={false} 且父层禁用 | 本层允许交互，loading 仍能上锁 |

本章只提供 default、primary 和 danger 三个颜色角色。没有对齐所有预设色，两个汉字的文案可以用 autoInsertSpace 控制视觉间距。纯图标按钮务必给 aria-label，图标容器对辅助技术隐藏，读者听到的是动作名称。

## 让延迟只影响图标

```tsx
import { useState } from 'react';
import { Button } from 'aideal-ui';

export default function Checkout({ save }: { save: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit() {
    setBusy(true);
    try { await save(); setMessage('订单已保存'); }
    catch { setMessage('未能确认订单状态，请先检查订单列表'); }
    finally { setBusy(false); }
  }
  return <>
    <Button type="primary" loading={busy && {delay: 200}} onClick={submit}>保存订单</Button>
    <span role="status">{message}</span>
  </>;
}
```

src/button.tsx 里 locked 从当前 props 同步得出，useSpinner 只负责安排定时器。为什么依赖要写 busy 和 delay？每次父组件渲染都可能创建新对象。依赖整个 loading 会让频繁刷新的进度条不断取消定时器，动画永远等不到 200 毫秒。清理函数同时处理快速成功、参数变化和卸载。这个锁从 React 接收 loading 后生效，后台重试、跨标签页和网络超时仍需要订单接口的幂等设计。

链接的特殊之处在于浏览器不会执行 disabled 属性。我们在禁用时移除 href、退出 Tab 顺序，用 role 和 aria-disabled 保留语义，并拦截普通点击。仅改变透明度会漏掉键盘导航。已有的外层捕获监听器仍会先运行，授权逻辑不应依赖冒泡顺序。

## 定点验证

执行 pnpm test tests/button.test.tsx。假时钟推进到 150 毫秒时，用相同延迟的新对象重新渲染，随后推进 50 毫秒，图标应出现。另一个测试把按钮放进 form，先按空格，再切换为 submit 验证提交次数。执行 pnpm typecheck 还能验证负例，如果未来误放宽了链接属性，@ts-expect-error 自身会报错。

按钮旁边还需要一个取消入口。下一篇通过一组可换行的操作按钮讨论间距归属、分隔符与 RTL 布局。
