# 83 · 从一键复核到等待回执，Button 的图标与文字如何配合

上一章给待复核的卡片加了边框光束。真正提交时，用户要知道操作已经开始，接下来应该等回执。我们把动作名称、等待标记和可操作状态拆开设计。即使页面换了主题，按钮文字也要一直看得清。

## 用一张凭证做演示

```tsx
import { useState } from 'react';
import { Button, Space } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Verify() {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  async function confirm() {
    setPending(true);
    setNotice('正在核对');
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setNotice('核对完成');
    } finally {
      setPending(false);
    }
  }
  return <Space wrap>
    <Button variant="solid" icon="→" iconPlacement="end"
      loading={pending && { delay: 120, icon: '…' }} onClick={confirm}>
      核对凭证
    </Button>
    <Button disabled={pending} onClick={() => setNotice('')}>重置</Button>
    <span role="status">{notice}</span>
  </Space>;
}
```

在等待的 800 毫秒里，文字保留同一个动作名称。读屏用户通过 status 得知当前阶段。第 3 篇介绍过，锁定行为与图标显示可以使用不同时间点。上面的 120 毫秒只决定何时把箭头换成等待标记。把等待时间改成 50 毫秒再验证，短请求也应该立即阻止第二次点击。

## 图标和文案各自负责什么

[Ant Design Button](https://ant.design/components/button-cn/) 通过 iconPlacement 表达图标和文案在阅读顺序上的关系。本章的 start 与 end 依赖元素排列顺序，布局交给 flex，页面切换至从右往左阅读时无需用绝对定位重新计算。图标位于独立的 aria-hidden 容器中，等待状态替换内部节点。纯图标按钮仍应提供稳定的 aria-label。

两个汉字的短文案可以由 autoInsertSpace 控制间距。按钮用 Unicode 脚本属性判断纯文本是否恰为两个汉字，再用样式控制字距。这样复制文字、按可访问名称定位、国际化资源查找使用的是同一份文本。带图标、链接或文字类型的按钮保留原始字距。需要业务独立控制时，可以分别指定 root、icon 与 content 的类名和样式。

## 从颜色组合到浏览器测试

选择实心外观时，主色与其前景色成对生效。切换主题时同时切换这两个值，阴影可以继续使用过渡。验证时让浏览器保留正常动态效果，从触发切换开始逐帧读取样式，按照第 74 篇的方法计算文字对比度。等 220 毫秒后只取一次样本就只能看到终点。

```sh
pnpm exec vitest run tests/button.test.tsx tests/button-options.test.tsx
pnpm docs:build
pnpm e2e
```

单测关注 DOM 顺序、禁用状态、图标位置和名称。浏览器检查从浅到深再返回浅色，在各个采样时刻计算颜色关系。这两类检查分开以后，修改视觉规则时就可以独立判断语义是否改变。

一份批量复核工具通常还需要把原按钮参数交给外层组件。直接复制一遍属性类型会留下两处维护点。下一篇用 GetProps、GetProp 和 GetRef 让业务类型跟着组件变化。
