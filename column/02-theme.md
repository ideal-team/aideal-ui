# 02 · 同一页面两套主题，ConfigProvider 怎样继承颜色与交互配置

上一章让样式作为独立入口进入消费端。现在拿结算页做一次压力测试。左边是浅色表单，右边是深色预览，表单进入只读状态时，预览区仍允许操作。如果把主题和禁用标记都挂在 document 上，切换右侧配置就会污染左侧。

## 拆开两个传播路径

参考 [Ant Design 的主题定制](https://ant.design.antgroup.com/docs/react/customize-theme-cn) 和 [ConfigProvider](https://ant.design/components/config-provider-cn/)，这里采用局部作用域。React Context 负责尺寸、禁用、语言和方向等行为，CSS 变量负责真实 DOM 的视觉继承。我们保留了本项目早期色彩草案的分层思路。palettes 是具体色值，primary 和 onPrimary 表达角色，组件再消费这些角色。把白字永久写死在按钮里会在浅蓝色的暗色主题主按钮上产生阅读困难。

```tsx
import 'aideal-ui/style.css';
import { ConfigProvider, useConfig } from 'aideal-ui';

function Check() {
  const { disabled } = useConfig();
  return <button disabled={disabled} style={{
    background: 'var(--ai-primary)', color: 'var(--ai-on-primary)'
  }}>确认订单</button>;
}
export default function Preview() {
  return <ConfigProvider disabled>
    <Check />
    <ConfigProvider mode="dark" disabled={false}><Check /></ConfigProvider>
  </ConfigProvider>;
}
```

检查开发者工具。外层 disabled 是 true，内层是 false。如果实现写成 disabled || parent.disabled，内层按钮会失去解除禁用的能力。这里用空值合并运算符，只在参数缺省时继承。此配置是交互默认值，业务授权仍需服务端判断。

## 嵌套的成本与边界

同模式继承父级 tokens，切换明暗模式时从对应调色板重新计算，再合并本层覆盖。如果把浅色品牌覆盖原样搬到暗色背景，原先的对比度可能失效。代价是不同模式的品牌色要分别指定。Provider 实际渲染 div，所以应放在合法的块级容器内，不能插在 tr 与 td 之间。内联变量在服务端也能输出，不需要等待挂载后再改颜色。严格限制内联样式的站点要评估自己的 CSP。

还可以试一次反例。用 Portal 把 Check 送到 document.body，React 配置会随组件树传播，CSS 变量却留在原来的父元素上。后续浮层需要在新的 DOM 边界重新提供变量，或保留原来的 DOM 位置。

## 把配色变成可以失败的测试

测试先将每个 sRGB 通道归一化，再做线性化，按 0.2126、0.7152、0.0722 加权得到相对亮度。对较亮和较暗的两个值分别加 0.05 后相除。按 [WCAG 对比度说明](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) 对默认普通文本配色要求至少 4.5 比 1。把深色主题的 onPrimary 改成白色，执行下方命令就能看到失败。恢复后还要检查 CSS 默认变量与 TypeScript 定义是否完全同步。

```sh
pnpm test tests/theme.test.tsx
pnpm check
```

这个测试只覆盖默认的纯色组合，不能代表任意用户主题、透明背景或者整套产品已通过无障碍审核。下一篇让 Button 同时消费两条传播路径，并区分点击锁和加载动画。
