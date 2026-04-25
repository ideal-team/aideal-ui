# 31 · 选项卡还是分段选择？Tabs 与 Segmented 的两种焦点模型

上一节用 Skeleton 表达等待，用 Empty 表达结果为空。把“全部订单”和“退款单”放在两个页签里，会出现一个新问题。键盘用户只想经过退款页签，却因为方向键触发请求，刚刚填好的筛选条件也随着面板销毁了。另一方面，把行距从“紧凑”改成“舒适”，用户往往希望立即看到结果。视觉上都是几个互斥选项，它们需要不同的键盘和生命周期约定。

本篇对照 [Ant Design Tabs](https://ant.design/components/tabs/) 与 [Segmented](https://ant.design/components/segmented/)，前者负责在多个内容面板之间切换，后者只产生一个值。下面的工具条把两者放在一起。

## 用键盘走一遍

```tsx
import { useState } from 'react';
import { Segmented, Tabs } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Orders() {
  const [spacing, setSpacing] = useState(8);
  return <>
    <Segmented<number> legend="行距" options={[0, 8, 16]}
      value={spacing} onChange={setSpacing} />
    <Tabs label="订单视图" items={[
      { key: 'all', label: '全部订单', children:
        <div style={{ paddingBlock: spacing }}>
          <input aria-label="按订单号查询" />
        </div> },
      { key: 'audit', label: '待审批', disabled: true, children: null },
      { key: 'refund', label: '退款单', children: '暂无退款单' },
    ]} />
  </>;
}
```

在订单号框内写入 A17。Shift+Tab 回到面板，再回到当前页签。按向右键，焦点跳过禁用项落到退款单，原来的输入仍可见。按 Enter 后才切换。回到全部订单，A17 还在。现在加上 destroyOnHidden 再做一次，观察输入何时消失。

## 三个业务 key 和两套 DOM 引用

在 `src/navigation/Tabs.tsx` 中，selected 表示要展示的面板，focus 表示正在浏览的标题，stop 决定按 Tab 进入这一组时首先访问谁。三者都用业务 key 表达，不能存成数组下标。页面上只有一个可操作标题的 tabIndex 是 0，其他可选标题仍可以通过方向键聚焦。焦点离开整个 tablist 后重置 stop，下次回来优先进入当前选项。

方向键在可用项中循环。纵向使用上下键，横向根据 ConfigProvider.direction 决定左右，Home 和 End 分别去首尾。默认使用手动激活，Enter 与空格沿用原生按钮的 click。面板切换足够快时可用 activation="automatic"，方向键直接请求变更。父层提供 activeKey 时，onChange 只代表意图。指定的 key 消失或被禁用时，展示首个可用项，不在渲染阶段调用回调。如果所有项都不可用，就没有活动面板。

useId 的前缀和位置组成当前 DOM id，tab 的 aria-controls 与 tabpanel 的 aria-labelledby 双向关联。即使销毁隐藏的内容，也保留面板外壳，确保引用仍有目标。默认所有面板都挂载，hidden 不会终止 effect。昂贵请求要依赖当前活动 key 决定何时启动，不能假设“看不见就没执行”。本实现不包含可编辑页签、拖拽和溢出菜单。

## 再看分段选择

Segmented 直接复用单选章节的 RadioGroup，保留表单提交、重置、禁用和分组行为。未指定默认值时取首个可用项，显式传 null 可以保留空选。数字 0 是合法的选项值，进入 FormData 后才变成字符串。样式在支持 :has 的环境把原生单选压缩到视觉区域之外，再给外层画焦点框，旧环境仍显示单选圆点。

## 验证手动激活和焦点返回

```sh
pnpm exec vitest run tests/nav-tabs.test.tsx
pnpm check
```

测试直接核对活动项、焦点、双向引用、RTL 和非受控输入的生命周期。进一步可按照 [WAI-ARIA Tabs 模式](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) 在目标浏览器测试读屏顺序。

订单编辑页还会显示“首页 / 订单 / 编辑”和“填地址、选配送、确认”。下一篇要区分当前页面和当前流程步骤。
