# 15 · 五星评价里的三种状态，为什么鼠标移过第三颗星不该改写订单

上一篇的 Slider 拖动时就改变预览值。把相同方式搬到评分里，却得到一条奇怪的投诉。顾客已经给了五星，鼠标移向提交按钮，恰好经过第三颗星，订单就只剩三星。复现问题并不需要服务器。移动鼠标后，检查 FormData 就能看出选中的值有没有被意外改写。

## 构造一次不应保存的操作

```tsx
import { useState } from 'react';
import { Rate } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Review() {
  const [saved, setSaved] = useState(5);
  const [hover, setHover] = useState(0);
  return <form>
    <Rate legend="配送服务" name="delivery" value={saved} required
      onChange={setSaved} onHoverChange={setHover}
      tooltips={['差', '欠佳', '一般', '满意', '非常满意']} />
    <p>当前选择 {saved}，正在预览 {hover || '无'}</p>
    <button type="submit">提交</button>
  </form>;
}
```

初始状态第五颗星有下划线。指针停在第三颗时，前面三颗变成主题色，原来的下划线仍在，表单的 delivery 仍为字符串 "5"。点击第三颗才会请求改写为 3。移出后不需要把原值复制回来，只需丢弃预览。

## 将评分还原为一组互斥选项

参考 [Ant Design Rate](https://github.com/ant-design/ant-design/blob/5.24.5/components/rate/index.tsx) 的 character、tooltips 和继承禁用状态的处理。底层复用前文自己的 Radio，按分值生成同名选项。checked 只比较当前提交值，data-active 只决定着色，focus-within 负责键盘焦点。这三个值有可能各不相同。若把“亮起”直接当成“选中”，五星会被读成五个选项全部选中。

每颗星都要有分数名称。就算 visual character 换成相同的笑脸，aria-label 也能区分“1 星 · 差”和“5 星 · 非常满意”。这里刻意只支持整数评分，半星需要为每个半步提供清晰的键盘与触屏选择路径，仅用背景裁剪只能解决外观问题。

清空有一个容易忽略的约定。0 代表没有选择，此时表单不会生成 delivery 这一项。若接口要求数字 0，提交层需要显式转换缺失项。清除动作放在独立的普通按钮上，避免同一个单选框点两次变成空值。required 存在时，浏览器能阻止空值提交。禁用时不允许清除，重置时恢复初始选择并清除预览。

## 用三条断言区分三种状态

```sh
pnpm test tests/controls-rate.test.tsx
pnpm check
```

把鼠标移入改成直接调用 request，第一条用例会发现 FormData 被篡改。将原生单选替换成没有键盘处理的 span，方向键用例会失败。把受控值复制进本地再独立更新，最后一条用例会发现父层拒绝失效。下一篇继续看表单提交值。假如选项里既有数字 1，又有字符串 "1"，原生下拉框如何把它们区分开？
