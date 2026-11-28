# 82 · BorderBeam 光束沿着圆角移动时，为什么按钮仍然能点，焦点环也留得住？

第 81 篇的引导关闭了，键盘焦点回到启动按钮。新同事已经知道如何核对附件。眼前还有一张待复核的签收凭证，需要在一排相似的卡片里找到它。给整张卡片叠一层运动的渐变，鼠标点击可能被拦住。直接在按钮上裁剪，又可能把键盘焦点的外框一起裁掉。

我们把这张凭证做成一枚可以切换复核状态的按钮。文字告诉用户当前状态，光束只负责吸引注意。把系统设为减少动态效果，仍应该能找到按钮、知道复核结果并继续操作。

## 沿着上边缘点一下

```tsx
import { useState } from 'react';
import { BorderBeam, Button, type BorderBeamItem } from 'aideal-ui';
import 'aideal-ui/style.css';

const beams: readonly BorderBeamItem[] = [
  {color: [
    {color:'#386dff', percent:0},
    {color:'#a960ed', percent:60},
    {color:'#e95d85', percent:100}
  ]},
  {color:'#0eab8d', size:44}
];

export default function ReviewReceipt() {
  const [checked, check] = useState(false);
  const [paused, pause] = useState(false);
  return <div style={{display:'grid', gap:14, minWidth:0, maxWidth:340}}>
    <BorderBeam items={checked ? [] : beams} paused={paused}
      duration={5} lineWidth={3} size={72} outset={0}>
      <Button aria-pressed={checked} onClick={() => check(!checked)}
        style={{minHeight:76, borderRadius:18, position:'relative'}}>
        复核凭证 R-8501
      </Button>
    </BorderBeam>
    <output>{checked ? '已复核' : '等待复核'}</output>
    <Button onClick={() => pause(!paused)}>
      {paused ? '继续光束' : '暂停光束'}
    </Button>
  </div>;
}
```

点击按钮上边缘内侧两像素的位置。输出应变为“已复核”，两束光消失。按 Tab 到达暂停按钮，再按 Shift 和 Tab 返回，按回车。现在“等待复核”和两束光都回来了。焦点依然在原来的凭证按钮上，焦点环在边框之外。尝试暂停和继续，检查操作只影响动画。

## 两个矩形怎样留出一圈边框

打开 src/extras/border-beam.css。装饰层绝对定位，圆角继承按钮的 border-radius，padding 取 lineWidth。外层遮罩覆盖整个装饰层，内层遮罩只覆盖 content-box。用 [mask-composite 的 exclude 运算](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/mask-composite)去掉重叠区。两张遮罩同时覆盖的中心区域完全透明，留下三像素的环。

假设装饰层宽 300、高 74，四边 padding 都是 3，内层的矩形就只有 294 × 68。这片中间区域不会被运动的色块盖住。第 75 篇曾遇到一条水印刚好压着按钮文字经过的问题。这次把裁剪限制在独立装饰层，按钮本身仍然可以向外绘制焦点环。把 lineWidth 调得过大仍可能压住文字，尺寸要结合内容留白一起核对。

装饰层内部的伪元素是一块带渐变的正方形。设置 [offset-path 为 border-box](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/offset-path)，运动路径跟随包含块的圆角。让 offset-distance 从 0% 线性变化到 100%，正方形就走完一周。只显示与边框环相交的部分。动画由浏览器执行，React 无需为每一帧提交一次状态。

这里有一个容易复现的尺寸问题。把 size 从 72 改为 180。方块的半边长达到 90，沿上边移动时，可能同时碰到下边。那段多出来的光和 count 无关。参考 [Ant Design BorderBeam 对尺寸的说明](https://ant.design/components/border-beam/)，优先让 size 明显小于短边的两倍，再用最窄的真实容器复验。

## 两束光怎样错开半圈

对照 [Ant Design 6.7.0 的 BorderBeam](https://github.com/ant-design/ant-design/blob/6.7.0/components/border-beam/BorderBeam.tsx) 和[渐变计算](https://github.com/ant-design/ant-design/blob/6.7.0/components/border-beam/util.ts)。每一束都有相同的周期，起始位置由负的 animation-delay 决定。第 i 束从第 0 束开始计数，总共 N 束，延迟为负的 duration × i / N。周期五秒的两束光分别从 0 秒和负 2.5 秒起步，第一帧就相隔半圈。

- 只要相同的几束光时，设置 count。传入 items 时以数组长度为准，空数组直接移除装饰。每一项可以覆盖 color、lineWidth、outset 与 size，没写的字段沿用外层值。
- 色标的 percent 按 0 到 100 填写。将这个范围映射到方块的前 70%，最后 30% 留给透明尾部。示例的 0、60、100 对应 0%、42%、70%。输入先在新数组里排序，传入被冻结的配置也能工作。
- 不写 outset 时读取宿主四边的边框宽度，绝对定位从内边距边缘向外扩展。宿主设有 overflow 裁剪时，设置 outset 为 0 可以把动画留在内部。本例主动留在里面，以免和外侧焦点环重叠。

## 渲染装饰时怎样保留原来的按钮

src/extras/BorderBeam.tsx 只接收一个子元素。原生容器可以直接使用，当前实现只识别通过 forwardRef 转发的自定义组件及其 memo 包装，需要把 ref 和 className 传到实际的 HTML 容器。React 19 中仅通过 props 接收 ref 的普通函数组件仍会跳过装饰。我们组合原有 ref 和内部引用，获得真实节点后用 createPortal 将装饰放入该节点。这样包裹 Card 时，装饰对应整张卡片，卡片内部的正文区域仍归 Card 管理。服务端输出原有内容，浏览器拿到节点以后才添加装饰。

React 19 允许回调 ref 返回清理函数。组合引用时，从 child.props.ref 读出原回调，挂载时把真实节点传给它。若它返回清理函数，卸载时要清空内部节点并调用这份清理函数，避免再给原回调传一次 null。打开 tests/extras-border-beam.test.tsx，试着删掉 attach 返回的清理逻辑。按钮仍能点，但卸载断言会发现原回调的清理次数从一次变成了零。

请确保宿主可以容纳子节点并建立定位上下文。输入框、Fragment、没有转发 ref 的函数组件及显式静态定位的容器会保留原来的内容，跳过装饰。默认边框测量会观察宿主尺寸以及 class、style 的变化，卸载时断开观察器。使用明确的 outset 可以省掉这次测量。

光束节点设置 aria-hidden，没有 Tab 停靠点，pointer-events 设为 none。去掉这条样式再试一次边缘点击，装饰可能成为事件目标。即使事件冒泡后仍触发了宿主按钮，事件目标也已经改变，所以回归检查同时验证计算样式和实际操作。

## 让运动停下来，再看焦点和对比度

参考 [WAI 对暂停、停止和隐藏的说明](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)。示例保留显式暂停按钮，paused 只冻结当前位置。系统偏好减少动态效果或启用强制颜色时，样式表隐藏装饰并取消动画。浏览器缺少运动路径或遮罩合成能力时，不生成移动的方块。当前状态仍由文字和 aria-pressed 提供。

```sh
pnpm exec vitest run tests/extras-border-beam.test.tsx tests/extras-border-beam-ssr.test.tsx
pnpm docs:build
node scripts/check-beam.mjs
pnpm a11y
```

单元测试能验证渐变色标、错开的时间、原始 ref 和焦点能否保留。实际运动由浏览器测。脚本在 390 像素宽度读取伪元素的 offset-distance，改动圆角，沿边框点击，再用键盘恢复等待状态。暂停后跨过多个动画帧比较距离，最后模拟减少动态效果和强制颜色。两种模式下按钮都应可用，装饰层的运行中动画数归零。

第 74 篇查过浅色和深色下的静态对比度。现在看复核按钮，主题切换时文字和底色都有过渡。即使起点和终点的对比度合格，中间那几帧还能看清按钮吗？下一篇接着改进 Button 的交互并检查过渡过程。
