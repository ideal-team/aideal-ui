# 30 · 等待、空结果和失败，Empty 与 Skeleton 应该在哪一刻交接

上一章上传完一份对账文件，还要等校验结果。某次断网后，界面短暂地显示了“没有差异”。账务人员把这句话理解为所有记录都核对通过。追到代码才发现，页面只根据 `rows.length === 0` 决定是否展示空状态，接口报错也被转成了空数组。

## 从类型上保留失败原因

用联合类型把“已经得到结果”变成一个可检查的分支。先在演示中手动切换各阶段，不引入定时器和网络，方便直接检查状态转换。

```tsx
import { useState } from 'react';
import { Empty, Skeleton } from 'aideal-ui';
import 'aideal-ui/style.css';

type Result =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; rows: string[] };

export default function Review() {
  const [result, set] = useState<Result>({ kind: 'loading' });
  return <section aria-label="对账结果">
    <button onClick={() => set({kind:'ready', rows:[]})}>核对通过</button>
    <button onClick={() => set({kind:'error', message:'校验服务超时'})}>模拟失败</button>
    <button onClick={() => set({kind:'ready', rows:['订单 A 金额不同']})}>有差异</button>
    <Skeleton active loading={result.kind === 'loading'}
      paragraph={{rows: 2, width: ['90%', '55%']}}>
      {result.kind === 'error' && <div role="alert">
        {result.message}
        <button onClick={() => set({kind:'loading'})}>重试</button>
      </div>}
      {result.kind === 'ready' && (result.rows.length
        ? <ul>{result.rows.map(text => <li key={text}>{text}</li>)}</ul>
        : <Empty description="核对完成，没有差异" />)}
    </Skeleton>
  </section>;
}
```

重试按钮把演示切回等待，真实项目还需发起请求。请求完成后要比对文件标识与请求序号，迟到的旧文件结果不能替换当前文件。还记得 Form Store 对过期校验的处理吗？两个场景都有“最后发起的请求才有资格更新当前页面”这条约束。

## 占位节点如何约束数量和尺寸

参考 [Ant Design Skeleton](https://unpkg.com/antd@5.24.5/es/skeleton/Skeleton.js) 与 [Paragraph](https://unpkg.com/antd@5.24.5/es/skeleton/Paragraph.js)。loading 默认为 true，传 false 时直接返回 children。单个 width 只控制末行，数组按下标控制每行。标题、头像可以分别关闭，段落行数限定在 0 到 100，避免把接口返回的总记录数直接转成上万条占位节点。

占位尺寸应接近首屏真实内容。要展示 40 像素的头像，就在骨架上预留对应位置。占位图形统一隐藏于辅助技术，只提供一段“加载中”状态文本。动画仅在用户允许动效时生效。系统强制颜色模式下，显示状态文字以避免画面退化成一块白板。

## 第二次加载时不要销毁可编辑内容

Skeleton 会卸载被遮盖的子树。若表格里已有输入框，刷新时改回骨架会丢失焦点和本地编辑状态。首次等待用 Skeleton，有旧数据的刷新则保留原列表，沿用前文 List 的 loading 属性。两个行为的选择取决于能否继续展示上一次有效结果。

对照 [Ant Design Empty](https://unpkg.com/antd@5.24.5/es/empty/index.js)，description 省略时显示当前语言的默认文案，明确传 null 可隐藏说明。默认图形是本地 SVG，也能传图片地址。图片只作装饰，说明文字要独立传入。清除筛选或新建记录等交互操作作为 children 放在说明外面，不要把按钮塞进被隐藏的图形区域。

## 刻意引入一次错误

执行 pnpm test tests/data-placeholder.test.tsx，随后执行 pnpm check。把示例的 error 分支临时替换成 Empty，再点“模拟失败”，用户就再也找不到重试入口。组件测试还检查等待时没有可点击的清除按钮，完成后按钮可以用键盘或鼠标访问。JS 测试不能衡量布局偏移，实际页面需要在慢速网络和窄屏下观察占位区如何交接。

下一步把全部订单和退款单放到不同的 Tabs 面板，再用 Segmented 调节列表密度。两者看上去都像互斥选择，却要分别处理焦点移动、激活和子树保留。
