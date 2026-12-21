# 29 · 从 99+ 到 100%，Statistic 和 Progress 如何避免误报

上一篇把 120 条未读压缩成了 99+，实际值仍是 120。运营看板上同样会碰到展示值和原始值分离的问题。销售数量可能超过安全整数范围，平均金额需要固定小数位，一份已传完的对账文件还可能在校验时失败。把三个值交给同一个“格式化数字”函数，很容易把业务假设写进 UI。

## 先复现丢掉的一笔订单

```ts
const id = 9007199254740993n;
console.log(Number(id).toString()); // 9007199254740992
```

如果值先经过 Number，后面再用几位小数都救不回来。先和接口约定大整数用十进制字符串传输，进入前端时转换成 bigint，再交给 Statistic。这里要求运行环境支持 BigInt。金额的结算运算由业务层负责，显示层的舍入结果不应参与下一笔计费。

[Ant Design 5.24.5 的 StatisticNumber](https://unpkg.com/antd@5.24.5/es/statistic/Number.js) 在字符串上处理分组，通过补齐和截取小数控制 precision。我们的版本采用 Intl.NumberFormat，因此 3.1415 取三位得到 3.142。对于直接从原库迁移的页面，这个差异值得一条回归测试。precision 缺省时最多显示 20 位小数，指定时则固定最少和最多小数位。自定义分隔符在 formatToParts 之后按 group 和 decimal 分别替换，不会误伤负号或其他符号。formatter 存在时，格式化责任整体交给它。

## 文件上传完了，任务就成功了吗

```tsx
import { useState } from 'react';
import { Statistic, Progress } from 'aideal-ui';
import 'aideal-ui/style.css';

const phases = [
  { percent: undefined, status: 'normal', text: '读取文件' },
  { percent: 0, status: 'normal', text: '等待上传' },
  { percent: 100, status: 'normal', text: '正在核对' },
  { percent: 100, status: 'exception', text: '缺少订单号' }
] as const;

export default function ImportReport() {
  const [step, setStep] = useState(0);
  const phase = phases[step];
  return <>
    <Statistic title="累计订单" value={9007199254740993n} suffix=" 笔" />
    <Statistic title="平均金额" prefix="¥" value={28.1} precision={2} />
    <Progress label="文件传输" percent={phase.percent} status={phase.status} />
    <p role="status">{phase.text}</p>
    <button onClick={() => setStep(i => (i + 1) % phases.length)}>切换阶段</button>
  </>;
}
```

对照 [Ant Design Progress](https://unpkg.com/antd@5.24.5/es/progress/progress.js) 的 percent、status、showInfo 与 format。这里省略 percent 表示进度未知，不能用 0 占位。未知时省略 aria-valuenow，明确的零则必须保留。有限数值夹在 0 到 100 之间，视觉宽度、读屏数值和回调参数都取同一份结果。NaN 会直接抛出异常，提醒开发者检查分母为零的情况。

在这个场景里 100% 只表示文件传输完成。明确传入 status="success" 才附加成功文案，缺省百分比的成功状态按 100 处理。若校验失败，失败提示仍要可见，即使调用者隐藏了百分比。业务原因和下一步操作放在进度条之外，适合用独立的状态区域播报，避免每收到一小块数据就打断听众。

## 验收

```sh
pnpm test tests/data-metrics.test.tsx
pnpm check
```

将实现里的 bigint 转成 Number，第一条测试会发现末位从 3 变成 2。再把 percent 的默认值改成 0，未知阶段的 aria-valuenow 断言会失败。浏览器里可以开启减少动画偏好，未知进度应改为静态斜纹。

下一篇把对账结果接回列表。等待第一条结果、确实没有差异、接口错误三种状态需要不同的界面，尤其不能让正在加载的空白一闪而过。
