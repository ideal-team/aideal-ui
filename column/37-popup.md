# 37 · 退款按钮靠近屏幕边缘时，Tooltip 与 Popover 该往哪边开

上一篇让浏览器管理 Modal 的焦点和顶层顺序。现在客服想知道退款期限。读一句帮助文字不应让整张订单变得无法操作。我们对照 [Tooltip](https://ant.design/components/tooltip/)、[Popover](https://ant.design/components/popover/)、[Dropdown](https://ant.design/components/dropdown/) 与 [Popconfirm](https://ant.design/components/popconfirm/) 的受控 API，抽取一个 Trigger，分别处理描述信息、交互内容、动作列表和轻确认。

## 先算一张纸上的矩形

视口宽 200、高 100。按钮左上角在 (170,90)，宽 20、高 10。面板宽 90、高 40，间距 8。要求向下打开，但下面剩余空间是零。翻转到上面后，纵坐标是 90 − 40 − 8 = 42。初始横坐标 135 会让右边界到达 225，因此左边压到 200 − 90 − 8 = 102。把这组数字写进 tests/popup.test.tsx，位置算法就可以独立验证。

先比较主轴两侧空间。首选方向放不下且对侧更宽才翻转。再在两个轴上夹取坐标。getBoundingClientRect 与 fixed 都用视口坐标，不要再加 scrollY。嵌套滚动容器的 scroll 事件需要在捕获阶段监听。ResizeObserver 同时观察按钮与面板，异步内容增高时重新计算。这里没有实现任意旋转、箭头偏移、移动端虚拟键盘避让和多级嵌套浮层调度。

## 区分提示和交互

```tsx
import { Tooltip, Popconfirm, Dropdown, Space } from 'aideal-ui';
export default function Refund() {
  return <Space>
    <Tooltip title="签收后七天内可以申请">查看期限</Tooltip>
    <Dropdown items={[{key:'print', label:'打印'}]}
      onSelect={key => console.log(key)}>更多</Dropdown>
    <Popconfirm title="确定撤销申请？" onConfirm={() => console.log('撤销')}>
      撤销申请
    </Popconfirm>
  </Space>;
}
```

Trigger 自己渲染原生按钮，children 请传文字或图标，避免嵌套交互元素。提示用 aria-describedby 把描述绑定到触发器，可用键盘聚焦，Escape 清除。交互面板通过按钮点击打开，aria-expanded 表示真实状态，外部 pointerdown 或焦点离开时请求关闭。动作列表使用原生按钮和 Tab 顺序，暂不声明 menu 角色，因为这会额外承诺方向键和焦点管理。异步高风险操作应继续使用受控 Modal，保留加载与错误详情。

使用原生手动 popover 的浏览器可以离开祖先裁剪区域。其他环境回落到 fixed，对存在 transform 的祖先要单独检查。执行 pnpm test tests/popup.test.tsx，再在真实页面测试窄屏、祖先滚动、Tab 和 Escape。单测的矩形来自人工输入，无法验证浏览器顶层绘制。

轻确认只解决操作前的疑问。操作之后，成功通知可以自动消失，失败原因却往往需要一直保留。下一篇讨论这些反馈该活多久。
