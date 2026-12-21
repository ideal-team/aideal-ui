# 32 · 页面位置与流程进度，给 Breadcrumb 和 Steps 找准“当前”

上一节从订单列表进入退款单。这一页同时出现两行结构相似的文字。第一行是“工作台 / 订单 / 申请退款”，第二行是“选择商品 / 填写原因 / 提交”。如果把两行都实现成可以自由点击的标签页，用户可能绕过必填字段直接到达提交页。返回工作台时，又失去了浏览器原生的链接操作。

先回答两个问题。页面层级由谁提供？流程是否允许跳步？我们将前者交给路由，将后者交给业务状态，组件只负责表达两种不同的当前项。

## 让两行导航同时工作

```tsx
import { useState } from 'react';
import { Breadcrumb, Steps } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Refund() {
  const [current, setCurrent] = useState(0);
  const [reason, setReason] = useState('');
  const ready = reason.trim().length > 0;
  return <>
    <Breadcrumb items={[
      { key: 'home', title: '工作台', href: '/' },
      { key: 'orders', title: '订单', href: '/orders' },
      { key: 'refund', title: '申请退款' },
    ]} />
    <Steps current={current} onChange={setCurrent} items={[
      { key: 'item', title: '选择商品' },
      { key: 'reason', title: '填写原因' },
      { key: 'submit', title: '提交', disabled: !ready },
    ]} />
    {current === 1 &&
      <input aria-label="退款原因" value={reason}
        onChange={e => setReason(e.target.value)} />}
    {current === 2 && <p>待确认的退款原因：{reason}</p>}
  </>;
}
```

这是一个已选择商品的示例。第二步输入空格，确认第三步仍不可点。写入“规格不符”再进入提交页。返回第二步，输入仍在，因为状态放在组件上方。实际申请还要由服务端核对商品可退性与权限。

## 页面路径不应当发明额外状态

对照 [Ant Design Breadcrumb](https://ant.design/components/breadcrumb/)，我们保留 items 和可替换的 separator，由调用者交付已经解析好的标题和 href。动态路由、参数转义、租户前缀都留给应用。组件按数组顺序输出 nav 和有序列表，最后一项标注 aria-current="page"。即便它有 href，也只在这里显示文字。分隔符是装饰，设为 aria-hidden，传入的 separator 不应再放交互元素。

`src/navigation/Steps.tsx` 的 navigationHref 以固定基地址解析相对路径，检查协议再返回原 href。这样保留浏览器真实页面中的相对路径语义，同时拒绝非 HTTP(S) 协议。这个策略允许跨站地址，产品如果仅允许站内导航，需要先用自己的可信路由表筛选。禁用或无法解析的层级仍占位置，避免用户误解路径。

## 当前步骤可以同时处于错误状态

参考 [Ant Design Steps](https://ant.design/components/steps/) 的 current、status 与单项配置。current 是从零开始的位置，数组长度表示全部结束。异常的负值归零，超出末尾按完成处理，非整数回到首项。每个步骤单独计算状态。

| 输入 | 默认状态 |
| --- | --- |
| 位于当前项之前 | finish |
| 等于当前项 | 组件 status，缺省 process |
| 位于当前项之后 | wait |
| 该项显式指定 status | 使用单项设置 |

当校验失败，填写原因这一项可以同时具有 aria-current="step" 和 error。前者说明位置，后者说明结果。用一个布尔值合并它们就会丢掉这条信息。界面为每个状态渲染文字，颜色只作辅助。

步骤缺省只展示，传入 onChange 才生成按钮。这个实现没有内部跳步状态，应用可以在校验成功后才传入新的 current。若流程动态插入步骤，应用应按稳定的业务 key 保存当前步骤，再根据新数组求索引，避免旧的数字突然指向另一页。

## 验收方法

```sh
pnpm exec vitest run tests/nav-steps.test.tsx
pnpm check
```

测试刻意传入带换行的非网页协议，核对只产生一个合法链接。再单独检查出错的当前步骤、所有步骤完成和受控拒绝。用浏览器打开示例，验证祖先链接能在新标签页打开，步骤按钮不会意外提交周围表单。

接下来把订单导航扩成带子目录的侧栏。折叠一组链接和折叠一组表单看起来相像，它们可以共享什么状态，又分别要保留什么语义？
