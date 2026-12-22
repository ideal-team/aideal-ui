# 77 · 两个滑块重合后怎么拖开？从价格区间到半星评分

上一章的门店多选和本章的价格区间，提交时都可以用 FormData.getAll 读出一组值。区别在于，两个门店调换顺序，通常仍能发货。价格区间的第一项和第二项却各有职责。把下限从 20 拖到 80，刚好和上限重合，再往右拖，正在编辑的究竟是哪一个？

## 先做一次只靠键盘的配送筛选

第 14 篇用一个原生滑块控制最高价，第 15 篇用一组单选框记录整数评分。现在配送员要挑选价格合适、客户评价至少三星半的订单。试着只用键盘完成这次筛选。

```tsx
import { useState } from 'react';
import { Button, Rate, Slider } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function DeliveryFilter() {
  const [price, preview] = useState<[number, number]>([20, 80]);
  const [applied, apply] = useState<[number, number]>(price);
  const [rating, rate] = useState(3);
  const [receipt, show] = useState('');
  return <form style={{display:'grid', gap:12, minWidth:0}} onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    show(JSON.stringify({ price: data.getAll('price'), stars: data.get('stars') }));
  }}>
    <div>预览 {price.join(' 至 ')} 元</div>
    <Slider range name="price" value={price} min={0} max={100} step={5}
      aria-label="配送费用" ariaLabelForHandle={['最低运费', '最高运费']}
      formatValue={n => n + ' 元'} onChange={preview} onChangeComplete={apply} />
    <div>最近确认 {applied.join(' 至 ')} 元</div>
    <Rate legend="客户评价下限" name="stars" allowHalf allowClear={false}
      value={rating} onChange={rate} />
    <div>至少 {rating} 星</div>
    <Button type="primary" htmlType="submit">核对筛选条件</Button>
    <output style={{overflowWrap:'anywhere'}}>{receipt || '尚未提交'}</output>
  </form>;
}
```

聚焦“最低运费”，按 End。两个数字都变成 80。继续按向右键，下限停在 80。按 Tab 切换到“最高运费”，再按向右键，上限变成 85。下一个 Tab 到达已选中的三星，向右一次就能选中三星半。提交后应看到 `{"price":["80","85"],"stars":"3.5"}`。原生表单会将数字序列化成字符串，业务接口要求数字时仍须转换。

换成鼠标，再让两个滑块重合。松手后从重合处重新向左拖，下限应当分离。长按方向键或拖动期间，对比“预览”和“最近确认”两行，只有结束本次操作时才刷新第二行。

## 先算格点，再算另一个滑块给出的边界

参考 [Ant Design Slider 文档](https://ant.design/components/slider/)和[第 5.24.5 版源码](https://github.com/ant-design/ant-design/blob/5.24.5/components/slider/index.tsx)，range 同时改变 value、defaultValue 和两类回调。这里把范围固定为两个端点，单值调用继续接收 number，双值调用接收二元组。输入允许只读元组，回调会收到一份新数组。两个端点缺省都从 min 开始。

第 14 篇有个看似不规整的例子，min 为 1，max 为 10，step 为 4。可用值是 1、5、9。沿用这项兼容行为，先算出最多可走两步，再把索引 0、1、2 映射到整段轨道。这样上限拖到最右也只会提交 9。小数步长采用有效位归整减轻浮点尾差，涉及金额结算时建议先把业务单位换成整数分。

初始数据和父级回写时，对两端分别吸附到格点，再按从小到大排列。交互过程中只允许修改正在操作的那一端。假设当前区间为 [5, 9]，向左拖动上限时，最低只能到 5。若每次移动都排序，就会在越过另一个端点时交换身份，手上拖的仍是原来的滑块，回调里变化的却成了另一个值。

[WAI 多滑块模式](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/)要求焦点顺序稳定，并反映相互依赖的可选范围。我们保持两个原生 range 输入的 DOM 顺序，给下限设置动态 max，给上限设置动态 min。即使两个坐标相同，读屏仍能按名称区分，Tab 顺序和表单字段顺序也没有变化。两个输入都用 name="price"，若只调用 get，就只会读到下限。

## 重合时把决定推迟到第一次有效位移

打开 src/controls/Slider.tsx。点在空轨道上时，比较两个端点到点击位置的距离，优先移动更近的一端。点在滑柄上时则记录按下位置与中心的偏移，防止手指刚按下就让数值跳动。若两个滑柄重合，暂不指定操作对象。第一次移动跨过步长时，减小数值就选下限，增大数值就选上限。一旦选定，本次拖动不会中途换手。

竖向、反向和从右向左的页面先把物理坐标换成数值递增的方向。轨道捕获当前指针，同时出现其他指针时忽略它们。松手、丢失捕获、调整键释放或失焦都可能结束操作。第 14 篇的 pending 仍然只消费一次。取消手势、禁用和表单重置会丢弃待完成的提议，取消本身不会撤销此前已经发给父组件的 onChange。

方向键每次走一步。Home、End 分别到达本端允许的边界。PageUp 与 PageDown 按全程步数的十分之一向上取整，至少一步。受控父组件可以拒绝提议，此时 onChangeComplete 中仍是本轮最后一次提议，表单提交则以父组件真正写回的值为准。

## 半星为什么要有十个单选项

对照 [Ant Design Rate 文档](https://ant.design/components/rate/)和[上游封装](https://github.com/ant-design/ant-design/blob/5.24.5/components/rate/index.tsx)，使用 allowHalf 开启半星。五颗星对应十个可选分数，从 0.5 到 5。每半颗都有一个真实的 Radio 和独立的名称。第四颗的前半是 3.5 星，后半是 4 星。它们同属一个原生单选组，按 Tab 可进入当前选项，随后用方向键在半步之间移动。

绘制时两个选项各占一半宽度，内部显示同一个宽度为 200% 的字符，后半向行首偏移一个选项宽度。利用逻辑方向处理从右向左的布局。选中的那一半有下划线，悬停只改亮起的范围，键盘接手时清除悬停预览。开启系统强制颜色后，改为显示原生单选和数字，避免主题覆盖后只能猜半颗星是哪一侧。自定义 character 时适合使用单个图形，长文本请写在 legend 或提示中。

## 让类型和真实输入互相验证

```sh
pnpm test tests/controls-slider.test.tsx tests/controls-rate.test.tsx tests/controls-range.test.tsx
pnpm build
node scripts/check-range.mjs
pnpm demos
```

测试先冻结一组顺序颠倒的初值，检查组件没有原地排序。接着模拟连续按键、重合拖动、另一根手指插入、父组件拒绝和原生重置。scripts/check-range.mjs 还会检查 components.json 里的两组 Slider 签名，使用构建后的声明编译 scripts/fixtures/range.tsx。若 AI 助手把三元素数组交给 range，类型检查应拒绝它。故意去掉对应的报错预期注释就能看到错误。

我还在 Chrome 的 320 像素宽预览中把 [20, 80] 拖成 [80, 80]，重新按下向右拖到 [80, 95]，再模拟触屏点击左边的轨道，得到 [15, 95]。完成回调一共三次。触屏模拟无法代替真实设备上的读屏手势，发布前还要用目标设备复查。当前实现没有覆盖任意数量的滑柄和拖动整段区间。

现在筛选结果可以明确区分预览、确认和最终提交。配送员上传签收凭证时，还需要区分选中文件、传输进度和服务端确认。下一篇继续扩展 Upload。
