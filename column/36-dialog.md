# 36 · 一套关闭协议实现 Modal 和 Drawer，按下 Escape 之后谁做决定

第 2 篇留下了一个 Portal 问题。弹窗要越过裁剪容器，还要保留局部主题。考虑订单详情抽屉中的退款确认框。用户按下 Escape，应先关闭确认框，焦点回到退款按钮，抽屉仍然保留。只在 body 末尾追加一个更高 z-index 的 div，还要自己处理背景隔离和焦点。

## 让浏览器管理顶层

参考 [Modal](https://ant.design/components/modal/) 与 [Drawer](https://ant.design/components/drawer/) 的 open、footer、placement、maskClosable 等接口。底层实现选择 [HTMLDialogElement.showModal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal)。节点在 DOM 中保持原来的祖先，进入浏览器顶层绘制，父级的 CSS 变量仍能传入。此实现要求现代浏览器支持原生模态对话框。普通 open 属性不会启动同一套模态行为，因此只在客户端 effect 调用方法。

```tsx
import { useState } from 'react';
import { Button, Drawer, Modal } from 'aideal-ui';
export default function Order() {
  const [detail, setDetail] = useState(false);
  const [ask, setAsk] = useState(false);
  return <>
    <Button onClick={() => setDetail(true)}>查看订单</Button>
    <Drawer title="订单详情" open={detail} onClose={() => setDetail(false)}>
      <Button onClick={() => setAsk(true)}>退款</Button>
      <Modal open={ask} title="确认退款" onCancel={() => setAsk(false)}
        onOk={() => setAsk(false)}>演示环境不会发起交易。</Modal>
    </Drawer>
  </>;
}
```

## 从关闭意图到状态变化

Escape 会触发可取消的 cancel 事件。我们先 preventDefault，再按 keyboard 配置发出回调。如果父组件因为正在提交而拒绝关闭，DOM 就应保持原状。若漏掉第一步，React 仍持有 true，但原生窗口已经关闭，再次设置 true 也不会触发 effect。这里要求业务始终从 open 驱动关闭，不要在子表单中直接用 method="dialog" 绕开协议。

遮罩点击走另一条路径。dialog 自身 padding 为零，面板内边距移入子容器。只有事件目标就是 dialog 时才当成点击空白层。操作栏默认用第三章的 Button，footer 传 null 时完全移除。关闭时如果当前焦点还在对话框内，尝试返回打开前仍连接到文档的控件。页面滚动通过 :has 和 :modal 匹配，只要另一层仍然打开，锁就会保留。较旧浏览器若不支持这些选择器，需要单独的滚动锁方案。

## 拆分验证

执行 pnpm test tests/dialog.test.tsx。测试替身只模拟 showModal、close 和初始聚焦，用于验证取消协议、背景点击和销毁。真实的顶层顺序、焦点约束和滚动行为仍需 Chrome 验证。依次打开上面两个层，再按两次 Escape，期望第一次回到退款，第二次回到查看订单。将 destroyOnClose 设为 true 再试一次，确定关闭后表单内容是否按预期丢弃。

如果只想解释“为什么暂时不能退款”，强制用户进入模态状态太重了。下一篇将同一场景缩到一个有定位能力的非模态浮层。
