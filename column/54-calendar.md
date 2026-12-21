# 54 · 键盘翻到下个月，需要发请求吗？给 Calendar 分开焦点、选中与月份

上一篇把配送日期保存为 YYYY-MM-DD，绕开了跨时区显示偏移。现在仓库希望整月展示可预约时段。默认选中 1 月 31 日，使用者按 PageDown 想看看 2 月有没有空位。若把翻页和选中写成同一逻辑，2 月 29 日可能在用户按确认之前就被预约。

## 把三种变化画成时间线

对照 [Ant Design Calendar 的面板与回调](https://unpkg.com/antd@5.24.5/es/calendar/generateCalendar.js)，本版选取月视图、disabledDate、cellRender 和两类通知，并收窄它们的含义。cursor 决定哪个按钮能从 Tab 进入，面板月份从 cursor 推导。selected 记录实际选中。today 由应用根据业务时区显式传入，服务端静态页面和客户端无需各自猜一次“今天”。

| 操作 | 焦点或游标 | 选中 | 应用能收到的消息 |
| --- | --- | --- | --- |
| 默认选中 2024-01-31 | 1 月 31 日 | 1 月 31 日 | 无 |
| PageDown | 2 月 29 日 | 1 月 31 日 | onPanelChange('2024-02') |
| 向右，界面从左向右排 | 3 月 1 日 | 1 月 31 日 | onPanelChange('2024-03') |
| Enter | 3 月 1 日 | 3 月 1 日 | onChange('2024-03-01') |

加载整月库存可接在 onPanelChange 上，真正的选择接在 onChange 上。首次加载由调用方负责。对于有副作用的预约动作，还要让用户通过独立表单确认。禁用日期允许方向键经过，按钮通过 aria-disabled 提供说明，点击分支再阻止提交。这样跨越整周假期时，方向键不会突然跳过不可用的区域。

## 手动检查闰月

```tsx
import { useState } from 'react';
import { Calendar } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Schedule() {
  const [date, setDate] = useState('2024-01-31');
  return <>
    <Calendar today="2024-01-30" value={date} onChange={setDate}
      onPanelChange={month => console.log('查询', month)}
      firstDayOfWeek={1}
      disabledDate={day => day === '2024-03-02'}
      cellRender={day => day.endsWith('-15') ? <small> 盘点</small> : null} />
    <p>当前选择 {date}</p>
  </>;
}
```

焦点停在 1 月 31 日时按 PageDown。直接执行“当前月加一，保留 31 日”会把无效的 2 月 31 日进位到 3 月。monthStep 先把月份挪到目标月的下个月，再传入日期 0 回到目标月最后一天。取这个数字和原日号的最小值，就得到 2 月 29 日。再向前翻时从当前游标计算，所以随后到达 3 月 29 日。若产品要求记住月末偏好，还要多保存一个用户最初选择的日号。

## 从日序号生成网格

日序号使用前文的 civilDay。先求月初前的空格数，再用“空格数加本月天数”除以 7 向上取整得到行数。第 r 行第 c 列对应月初加 7r + c，再减空格数。月外渲染空单元格，避免相邻两月出现同名可点击按钮。上下分别加减 7，左右随 RTL 翻转，Home 和 End 根据一周首日计算。日期按钮使用完整日期作名称，cellRender 适合插入简短的视觉补充，不应嵌套新的按钮。关键业务说明还要在网格外提供可读文本。

执行 pnpm test tests/extras-calendar.test.tsx 后，再用 Tab 进出一次网格。整张网格只应有一个日期进入 Tab 顺序。通过方向键移到新月份后，原按钮已经卸载，effect 需在新节点出现后把焦点移回 tabindex 为 0 的日期。直接点击上月或下月按钮则保留工具栏焦点，方便连续翻页。最后尝试 0001 年 1 月和 9999 年 12 月，不能让用户跨出支持范围。

接下来给盘点日配置自选颜色。颜色配置既要能从主题取默认值，又要能放进原生表单提交，我们将从一个格式受限的 ColorPicker 开始。
