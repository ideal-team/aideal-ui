# 58 · Splitter 拖动了 40 像素，为什么两栏没有变成 70 比 30

上一篇的轮播适合逐张阅读凭证。需要核对单号时，客服还要同时看备注。产品希望初始左右平分，拖动后记住偏好，同一个账户换到较小屏幕也能继续使用。先做一道可以在纸上验收的题。容器宽 220 像素，中间手柄占 20 像素，向右拖 40 像素，左栏的占比是多少？

## 用可分配空间做分母

初始可分配宽度为 200，左栏宽 100。拖动后变成 140，占比 70%。如果直接用容器宽度，得到 50 + 40 / 220 × 100，约为 68.18。手柄视觉上只有 4 像素，但触摸命中区域和布局实际占了 20 像素；两者不应混用。参考 [Ant Design Splitter 的布局和回调设计](https://unpkg.com/antd@5.24.5/es/splitter/interface.d.ts)，我们先限定为两个面板，所有输入和回调都用首个面板在剩余空间里的百分比。

```tsx
import { useState } from 'react';
import { Splitter } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Compare() {
  const [percent, setPercent] = useState(50);
  return <>
    <Splitter label="调整订单备注区域" size={percent} min={25} max={75}
      onResize={setPercent} onResizeEnd={n => console.log('请求保存偏好', n)}
      style={{height: 180, maxWidth: 720}}>
      <article>订单 001，收货时核对包装</article>
      <aside>凭证 001</aside>
    </Splitter>
    <button onClick={() => setPercent(50)}>恢复均分</button>
  </>;
}
```

两栏的 flex-basis 都为零，flex-grow 分别是 percent 和 100 − percent，手柄不伸缩。min-width 和 min-height 需归零，否则不可断行的长单号会使面板拒绝缩小。内容放在独立滚动区。如果垂直堆叠，请指定容器高度。测量以可见边界为准，避免给根节点加边框、内边距或 gap，需要留白可包在外层。

## 只用拖动开始时的基准值

在 pointerdown 记录指针编号、初始坐标、初始比例与可用长度，并请求指针捕获，让移动到细手柄外的触摸仍能继续更新。每次 move 都从开始点计算总位移，无需把每一帧舍入的百分比继续累加。比例经过 min 和 max 夹取，RTL 时水平方向反转。若拖动途中外层尺寸变化，当前操作仍使用最初测量值，下次按下才重新读取。

完成路径也容易写重。pointerup 之后浏览器还可能发送 lostpointercapture。三个结束事件共用同一函数，先清空拖动记录，再触发一次 onResizeEnd。取消操作保留最后一次预览值。受控模式下回调给的是请求值，若业务会拒绝部分调整，持久化前请以父组件认可的值为准。需要跨设备保存比例时，可以限制写入次数，不要让每一次 pointermove 都发起网络请求。

## 不能只验收鼠标

手柄使用可聚焦的 separator，aria-controls 指向第一个面板，aria-valuenow 与 CSS 取相同比例。左右排列时，分隔线本身是竖线，aria-orientation 应为 vertical，水平方向键移动。上下排列反过来。Home 和 End 直接到达边界。执行 pnpm test tests/extras-splitter.test.tsx，检查 220 像素的例子、RTL、受控拒绝和重复结束。真实触摸屏上再用第二根手指碰一下，首个指针的坐标基准不应被覆盖。

下一篇把这张核对单做成可查看的样例。页面需要标识演示环境，还要给打印件附上可扫描的入口。两个图层都是 SVG，却需要不同的交互与可读性约定。
