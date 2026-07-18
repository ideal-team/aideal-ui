# 53 · DatePicker、TimePicker 和 RangePicker，为什么“6 月 1 日”不应该变成一个时间戳

前面用级联选择表达了一个配送地址。订单还要约定送达日期和时间。用户在上海填了 6 月 1 日，另一位同事在洛杉矶打开同一张单，日历却显示 5 月 31 日。这种偏移常常在组件拿到数据前就发生了。

## 看清究竟选了什么

```ts
const instant = new Date('2025-06-01T00:00:00Z');
console.log(new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', dateStyle: 'short'
}).format(instant)); // 5/31/25
```

这是同一个瞬间在另一个时区的合理结果。配送表单的输入却是约定日期，直到业务补齐所在地、时区和时间规则前，都应该保留日历上的年月日。本章对照 [Ant Design DatePicker](https://ant.design/components/date-picker/) 与 [TimePicker](https://ant.design/components/time-picker/) 的单选和区间接口。为了复用移动端原生输入和表单校验，值采用固定宽度字符串或 null。它与基于 Day.js 的调用代码需要在边界上转换，不支持自定义面板和任意日期格式。

| 场景 | 保留的值 |
| --- | --- |
| 约定配送日期 | 2025-06-01 |
| 每天开门时间 | 08:30 |
| 只选了开始日期 | ['2025-06-01', null] |
| 清除单个日期 | null |

## 用原生表单试一次

```tsx
import { DatePicker, TimePicker } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Delivery() {
  return <form onSubmit={event => {
    event.preventDefault();
    console.log(Object.fromEntries(new FormData(event.currentTarget)));
  }}>
    <DatePicker.RangePicker names={['from','to']} required
      legend="可配送日期" defaultValue={['2025-06-01', null]} />
    <label>到达时间 <TimePicker name="arrival" defaultValue="08:30" required /></label>
    <label>复核日 <DatePicker name="review" min="2025-06-01" /></label>
    <button type="reset">重置</button>
    <button>检查表单</button>
  </form>;
}
```

区间组件用 fieldset 和 legend 给两个输入命名，内部根据开始、结束值和外部 min、max 取交集。结束日期不能早于开始日期，允许同一天。上面的结束框不选时，浏览器会阻止提交。交互过程仍允许出现单边值，所以 onChange 的两个成员可分别为空。若要将已选的整个区间移到未来，先清空原来的结束日期，再更新开始日期。业务有“一次操作整体平移”需求时，应直接更新受控的二元组。

第一个坑是 `2025-02-31` 也符合正则。src/extras/date.ts 先验证形状，再用 setUTCFullYear 写入年、月、日并反向比较字符串。自动进位成三月会被发现。选择这个方法还有一个好处，公元 1 到 99 年不会被额外加上 1900。内部计算使用 UTC 只为获得稳定的日序号，组件对外仍给字符串。

第二个坑是把 `undefined` 和 `null` 混作“空”。沿用前文的 useControllableState，undefined 表示把值管理交给组件，null 表示父级明确清空。原生 input 的 value 取空串，表单重置通过 useFieldRef 恢复初始值。时间输入默认按分钟变化，开启 showSecond 后步长才改为一秒。日期与时间的屏幕样式取决于具体系统，可参阅 [MDN 日期控件](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date) 和 [时间控件](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/time)。

## 两个环境分别验收

```sh
pnpm test tests/extras-date
pnpm check
```

Node 测试用 1900、2000、2024 和公元 1 年验证闰日与早期年份。DOM 测试选择结束日期，读取真实 FormData，再点重置，检查另一端的 max 也被释放。手机端还需实际验证系统面板、键盘输入和清空操作。明确时区和夏令时冲突的策略留给业务，日期输入框不应自行推算。

下一章要在整个月份上标出不可配送日。我们会复用日序号，把翻月、焦点移动和真正选中拆开。
