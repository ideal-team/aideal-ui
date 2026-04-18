# 28 · Avatar 换人后仍然显示旧占位符？用图片身份管理失败状态与 Badge 计数

上一章把订单和事件排成列表。给列表加一个“当前处理人”筛选器，先点头像失效的王同学，再点头像正常的李同学。若同一个 Avatar 保存了 `failed=true`，第二张图甚至不会开始加载。右上角还要叠加一个未读数，超过 99 时视觉上可以缩写，但读屏用户应能知道实际有多少条消息。

## 一次只重置一张图片

观察 [Ant Design Avatar 5.24.5](https://unpkg.com/antd@5.24.5/es/avatar/Avatar.js) 里对 src 切换和 onError 的处理。AiDeal UI 把资源加载和外壳分开，固定外层尺寸和可访问名称，让内层 Picture 负责失败状态。React 用 key 识别子树，因此有了这样的代码。

```tsx
<Picture key={JSON.stringify([src, srcSet])} src={src} srcSet={srcSet}
  icon={icon} onError={onError}>
  {children}
</Picture>
```

srcSet 也在键里，同一默认地址可能换了另一组高分屏候选图。改资源后内层重新挂载，不需要先用上一个人的失败状态渲染一帧，再用 effect 纠正。更新未读数时 key 不变，失败图片不会反复请求。若同一地址已经恢复，业务可提供新的版本化地址，或者给整个 Avatar 换一次 key。

加载失败后按 icon、children、问号的顺序回退。此处 onError 只负责通知，不提供返回 false 取消回退的能力。文字建议传一两个字，过长会被裁切。本例没有用 JS 测量文字宽度，因此服务端和客户端能先给出相同的容器尺寸。

## 在按钮旁边显示数字

```tsx
import { useState } from 'react';
import { Avatar, Badge } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Inbox() {
  const [count, setCount] = useState(120);
  return <Badge count={count} label={count + ' 条未读'}>
    <button type="button" onClick={() => setCount(0)}>
      <Avatar alt="" size="small">王</Avatar> 王同学的消息
    </button>
  </Badge>;
}
```

按钮已有姓名，所以这里传空 alt，装饰性头像会被辅助技术跳过。如果头像独立出现，请提供完整姓名，例如 `alt="王同学"`。外层 span 保持这个名称，内部图片的 alt 为空，可以避免同一姓名被念两遍。文字头像里不要放可聚焦控件。

参考 [Ant Design Badge 的显示分支](https://unpkg.com/antd@5.24.5/es/badge/index.js)，先算可见性，再决定圆点或计数。count 限定为非负安全整数，超过上限只改变可见文本。默认 label 保留完整数值，示例里进一步加了单位。

| 传入值 | 用户看到的标记 |
| --- | --- |
| count 为 0，dot 开启 | 隐藏 |
| count 为 0，showZero 与 dot 都开启 | 0 |
| 只传 dot | 新消息圆点 |
| count 为 120，默认上限 | 99+ |

标记单独提供名称，不把整个按钮包成 img。浮动定位使用 inset-inline-end，RTL 下反转横向位移。样式设为 pointer-events: none，避免角标截住按钮边缘的点击。若希望用户在 Tab 聚焦时也听到未读数，可以把带计数的 aria-label 放到按钮上，并评估是否需要隐藏重复播报的标记。

## 让失败确实发生

```sh
pnpm test tests/data-identity.test.tsx
pnpm check
```

测试向第一张图片派发 error，断言出现占位字符，再依次换成 B、A，检查两次都创建了图片元素。另一个测试同时查询“通知”按钮和“120 条未读”标记。如果移走 Picture 的 key，切换图片的断言就会失败。浏览器端还应使用真实失效地址确认布局稳定，尝试在深色主题和 RTL 下点击角标附近。

接下来把未读数扩展为运营看板。金额要保留小数位，处理进度可能暂时未知，单一的计数格式已经无法表达这些含义。
