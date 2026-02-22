# 14 · Slider 的拖动预览和完成回调，怎样避免松手后多查一次

上一篇的验证码填满时可以发出完成信号。价格上限从 20 元拖到 65 元，过程中经过的 30、40、50 元也是合法值，却没有必要为每个值都查一次订单。观察一个细节，松手后点击页面空白区域，滑块又会失焦。若两个事件各自触发查询，即使用户只拖了一次，也会多查一次。

## 让页面显示两份数字

```tsx
import { useState } from 'react';
import { Slider } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Filter() {
  const [amount, preview] = useState(20);
  const [filter, apply] = useState(20);
  return <>
    <label htmlFor="budget">最高价格 {amount} 元</label>
    <Slider id="budget" min={0} max={100} step={5} value={amount}
      formatValue={v => v + ' 元'} onChange={preview} onChangeComplete={apply} />
    <p>订单筛选上限 {filter} 元</p>
  </>;
}
```

拖动到 65 元但别松手，上面的数字先变化。松手后，下面的数字才追上来。再试一次长按方向键和切换焦点。如果键盘操作被忽略，通常是代码只监听了鼠标的结束事件。

## 用一个待消费的值协调多种结束路径

参考 [Ant Design Slider 的单值接口](https://github.com/ant-design/ant-design/blob/5.24.5/components/slider/index.tsx)，保留 onChange 和 onChangeComplete。这里选择原生 range 作为单滑柄实现，复用键盘和表单能力。双滑柄的顺序约束、轨道标记与浮动气泡不在本节的接口内。

打开 src/controls/Slider.tsx。编辑时把最新提议记在 pending.current 中，随后请求更新。指针抬起、失去捕获、调整键释放或失焦都会调用 finish。第一件事是读出提议并马上把原位置设为 null，随后才调用业务回调。若业务回调让焦点移到结果区，第二个结束事件看到的就已经是空值。用 if (proposal) 会丢失 0 元，所以判断条件明确比较 null。取消手势和表单重置直接丢弃待处理值，不隐式发起查询。

这里的“完成”只说明一次编辑结束。父组件可以在受控模式下拒绝这次提议。若业务要求查询只能使用已批准的值，应在父层校验通过之后再调用接口。一旦用户连续完成两次拖动，旧查询仍可能更晚返回，前面 Form Store 的版本比较也适用于这里。

## 步长与上界不能分开计算

取 min=1、max=10、step=4。合法格点依次是 1、5、9，最后一个点并不等于最大值。先以 min 为原点计算最近的格点索引，再限制到最大索引，最后还原数值。小数步长使用有效位整理以减轻常见浮点尾数误差。它适合普通 UI 调整，大额精确计费应在业务层以整数最小货币单位计算。

```sh
pnpm test tests/controls-slider.test.tsx
pnpm check
```

单测覆盖多次 input 后释放、取消后失焦、受控拒绝和重置。真实指针捕获与竖向滑块键盘方向仍需浏览器验证。把连续预算换成一至五星的评价，会多出一个新的动作，指针仅仅经过第三颗星时应该可以预览，离开后却不能把原来的五星改掉。
