# 35 · 回到顶部之后，下一次按 Tab 会去哪里？实现 FloatButton 与 BackTop

上一章把审计目录放在滚动区里。审核员读完几十行记录，用键盘激活“回到顶部”。画面回到了开头，下一次 Tab 却跳到了页面底部的页脚。这是一个容易被截图掩盖的问题。滚动改变的是视口位置；键盘接下来从哪里继续，取决于焦点。

我们先实现一个固定在视口角落的操作按钮，再把滚动阈值、目标容器和焦点管理组合成 BackTop。这样“反馈”按钮也能共用同一套样式，却不用为滚动付出额外的监听成本。

## 让两个动作同时落在同一个区域

```tsx
import { useRef, useState } from 'react';
import { FloatButton } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Logs() {
  const area = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [detail, setDetail] = useState(false);
  return <section ref={area} style={{maxHeight:320, overflow:'auto'}}>
    <h2 tabIndex={-1} ref={title}>退款日志</h2>
    <button type="button" onClick={() => setDetail(!detail)}>
      {detail ? '隐藏明细' : '查看明细'}
    </button>
    {Array.from({length:60}, (_,i) =>
      <p key={i}>第 {i+1} 条 {detail && '已核对付款记录'}</p>)}
    <FloatButton.BackTop visibilityHeight={240}
      target={() => area.current}
      focusTarget={() => title.current}
    />
  </section>;
}
```

先把内部区域向下滚动 240 像素，按 Tab 到回顶按钮，按 Enter。标题获取焦点，再按 Tab 应落到“查看明细”。把 focusTarget 去掉，测试相同操作。标题上的 tabIndex={-1} 允许程序主动聚焦，而且不会在常规 Tab 顺序里新增一步。没有统一的页面标题选择器，因此组件让业务传入明确的焦点目标。

## 按钮的名字与位置

对照 [Ant Design FloatButton](https://github.com/ant-design/ant-design/blob/6.0.0/components/float-button/FloatButton.tsx) 的图标、内容、形状和主题配置，当前实现聚焦于原生按钮。label 必填并提供可访问名称。图标在读屏树中隐藏。如果传入可见 content，label 应包含相同的文字。底层始终写 type="button"，放在表单内部也不会提交。组件的 type 是颜色选择，含义与第三章 Button 的主色标记一致。

固定位置使用 inset-inline-end 适应从右往左的界面，底部给设备安全区留出距离。target 只负责指明谁在滚动。默认悬浮位置仍然相对视口；若容器有 transform，固定定位的包含块可能发生变化。多个悬浮操作同时存在时，可用 style 调整间距，避免遮挡正文、输入框或其他按钮。本章没有实现悬浮按钮组的展开交互。

## 三种时间顺序决定体验

参考 [Ant Design BackTop](https://github.com/ant-design/ant-design/blob/6.0.0/components/float-button/BackTop.tsx) 的 visibilityHeight、target 与 duration，默认阈值取 400。这里只依赖浏览器原生滚动，不实现自定义时长。独立 BackTop 与 FloatButton.BackTop 指向同一个组件。

1. 首屏在服务端没有窗口高度。只有阈值为零时直接渲染，其他情况先隐藏。挂载后立即测量，处理浏览器恢复旧滚动位置的情况。
2. 滚动过程中复用上一章的 observeScroll。帧回调只比较当前滚动距离和阈值，存储布尔值。399 像素隐藏，400 像素显示，继续滚动到 401 时可见状态不变。
3. 用户操作时先调用 onClick，调用者可以 preventDefault 取消动作。然后用 preventScroll 聚焦标题，再发出一次到顶的滚动请求。若先等待平滑滚动结束，触发按钮可能在离开阈值时就卸载。启用减少动态效果时使用 instant，避免被页面自身的平滑滚动规则再次带动。

## 测试要故意跨过阈值

```sh
pnpm exec vitest run tests/nav-float.test.tsx tests/nav-anchor.test.tsx
pnpm check
```

测试固定内部区域的位置值，把 requestAnimationFrame 替换为可推进的队列。在同一条用例中检查 399、400、0 三个点，还检查减少动态效果、焦点、取消操作、服务端输出与表单提交。把目标换成 window 后，也应在浏览器里验证点击和键盘，尤其是多层滚动区、移动端缩放和窄屏遮挡。

回顶按钮把焦点送到标题，另一种悬浮操作“处理退款”则要打开详情抽屉，随后可能再打开确认框。每一层何时接收焦点、关闭后回到谁身上，下一篇用 Modal 和 Drawer 继续处理。
