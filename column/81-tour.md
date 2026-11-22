# 81 · 附件卡片换列以后，Tour 如何找准目标并把焦点还给用户？

第 80 篇里，签收单展开后，后面的回执可能换列。新同事第一次进入订单页时，我们打算在回执旁放一张引导卡，告诉他下一步怎么核对。若在打开引导时只量一次位置，图片加载完，引导卡就可能指向错误的附件。更隐蔽的故障出现在关闭时。浏览器滚动过整页，启动按钮已在屏幕外，按 Tab 的人接下来会去哪里？

## 三步看清两个不同的结果

对照 [Ant Design Tour](https://ant.design/components/tour/) 的 steps、target、current、placement 与 scrollIntoViewOptions。这里用受控的 open 决定是否打开，当前步骤交给组件管理。前两步分别定位到附件摘要和归档按钮，最后一步没有目标，说明文字放在视口中央。

```tsx
import { useRef, useState } from 'react';
import { Button, Tour } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function ArchiveGuide() {
  const files = useRef<HTMLDivElement>(null);
  const archive = useRef<HTMLButtonElement>(null);
  const [open, show] = useState(false);
  const [result, report] = useState('等待核对');
  return <div style={{display:'grid', gap:16}}>
    <Button onClick={() => show(true)}>开始引导</Button>
    <div ref={files} style={{padding:12, border:'1px solid var(--ai-border)'}}>
      签收单一张，交接照片两张
    </div>
    <Button type="primary" ref={archive} onClick={() => report('模拟归档成功')}>
      归档凭证
    </Button>
    <output>{result}</output>
    <Tour open={open} onOpenChange={show}
      onClose={i => report('退出时位于第 ' + (i + 1) + ' 步')}
      onFinish={() => report('引导已完成')}
      steps={[
        {title:'核对附件', target:() => files.current,
          description:'先确认签收单和照片数量。'},
        {title:'确认归档', target:() => archive.current, placement:'top',
          description:'退出引导后，使用这里的按钮归档凭证。'},
        {title:'准备就绪', description:'完成引导不会自动提交订单。'}
      ]} />
  </div>;
}
```

点击“开始引导”，用右方向键前进，再点“上一步”，按 Escape。检查输出的步骤和启动按钮上的焦点。重新开始，走到最后点“完成”。只有随后主动点“归档凭证”才会看到“模拟归档成功”。业务操作与引导完成分别记录，避免在关闭介绍窗口时意外发出写请求。

## 等待目标出现，比拿到一个坐标更重要

打开 src/surface/Tour.tsx。target 可以传 DOM 节点，也可以传返回节点的函数。示例使用函数，因为渲染 JSX 时 ref.current 还可能为空。读取动作留在浏览器的 effect 里。即使服务端收到 open 为真，输出里也只有未打开的 dialog，不会访问 document 或尝试定位。

| 现场情况 | 重新测量的时机 | 界面响应 |
| --- | --- | --- |
| 附件尚未挂载或已经删除 | 页面挂载或移除节点 | 等待期间卡片居中，隐藏高亮框 |
| 同一张附件内容变高 | ResizeObserver 通知 | 按新尺寸计算高亮区域 |
| 附件自身没变，外层卡片换列 | 目标或祖先的 class、style、hidden 变化 | 重新读取目标的视口坐标 |
| 滚动列表或缩放窗口 | 捕获 scroll，监听 resize | 调整卡片和高亮框，完全离开视口时回到中央 |

只观察目标自身尺寸会漏掉第 80 篇的换列。假设内部按钮一直是 96 × 32 像素，容器把它向右移了 200 像素，它的宽高都没变。回归测试模拟修改父容器的 left，同时替换按钮的测量结果，检查高亮框是否跟着移动。

目标一开始在屏幕外时，进入步骤会尝试 scrollIntoView。相同目标、相同步骤只主动滚动一次，避免每次 scroll 再强行滚回去。设置 scrollIntoViewOptions 为 false 可以关闭自动滚动。这里采用矩形和视口判断，不能保证识别固定工具栏遮挡、所有祖先裁剪或持续运行的 CSS 变换。虚拟列表里根本没有挂载的项，仍需先让列表滚到业务记录。

## 用一组数字检验翻转

假设视口高 800，目标上边缘在 750，目标高 30，四周留 4 像素。扩展后目标下边缘在 784，下方只有 16 像素。引导卡高 120，默认向下放显然不够。共用的 floatingPosition 会检查相反方向的空间，切到上方。目标扩展后的上边缘是 746，减去 120 的卡片高度和 8 的间距，卡片顶端应在 618。把这个结果写进断言，比单看截图更容易找出偏移量被重复计算的问题。

引导卡支持上下左右和居中。屏幕过窄时限制宽度，内容过长时在卡片内滚动。动画只应用于高亮框。设置 animated 为 false 或系统偏好减少动态效果时，框的位置直接切换，主动滚动也覆盖调用方指定的平滑效果。

## 关闭时先判断谁拥有焦点

参考 [WAI-ARIA 模态对话框模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)。Tour、Modal 和 Drawer 共用内部的 useModalDialog。浏览器通过 showModal 管理顶层和背景交互，切换步骤只更新当前内容，再聚焦有 tabIndex 的标题。视觉高亮的区域仍属于背景。mask 为 false 只去掉遮罩颜色，本版不支持在引导过程中直接操作目标。

当引导嵌套在订单弹窗中，内层收到 cancel 后必须阻止默认关闭，由受控父级决定是否接受。外层检查事件目标，避免一次 Escape 一起关掉两层。设置 keyboard 为 false 会停用方向键和 Escape 的引导动作，显式关闭按钮仍然可用。文本框、组合输入和嵌套对话框保留自己的方向键。

关闭后的焦点恢复有两个条件。启动元素还在文档中，而且用户没有把焦点交给其他控件。若引导期间滚动了很远，还要让重新聚焦的按钮回到可见范围。仅断言 document.activeElement 相等会漏掉这一步。

## 检查父级拒绝、空列表和真实浏览器

传 current 后，onChange 报告下一步的零基索引。父级没有回写时，标题和高亮都应保留。步骤列表缩短时显示最后一个可用步骤，变为空数组时关闭对话框。完成只调用 onFinish 并申请关闭，主动退出走 onClose。非受控步骤在关闭后回到 defaultCurrent。

```sh
pnpm exec vitest run tests/tour.test.tsx tests/tour-ssr.test.tsx tests/dialog.test.tsx
pnpm docs:build
pnpm e2e
```

测试用 DOMRect 固定几何数据，用模拟的 showModal 和 close 检查回调与焦点，用 Node 环境验证服务端渲染。浏览器还要检查真实顶层、滚动、方向键、退出后再次打开，以及空目标的居中结果。模拟 DOM 无法验证浏览器的原生模态行为。

引导关闭后，页面上还有一张等待复核的凭证。下一篇用 BorderBeam 沿边框提示这张卡片。装饰光束经过按钮附近时，键盘焦点环仍然要清楚可见。
