# 41 · 点在弹层里面却被关掉，沿着两棵树排查 Portal

上篇把 ResizeObserver 连接到一个稳定的容器。换成条件渲染的浮层，观察对象会变，触发按钮和弹层甚至不在同一棵 DOM 子树里。如果外部点击逻辑只判断按钮容器是否 contains 事件目标，选项还没来得及响应，整个菜单就卸载了。

## 一次事件，两个包含关系

参考 [React Portal](https://react.dev/reference/react-dom/createPortal)、[rc-component/portal](https://github.com/react-component/portal) 和 [rc-util 的 useEvent](https://github.com/react-component/util/blob/master/src/hooks/useEvent.ts)。React 上下文沿组件树传播，原生事件的 composedPath 列出 DOM 传播路径。判定外部点击时，触发器和面板都应作为内部节点注册。这里使用 capture 阶段的 pointerdown，比 click 更早，能覆盖触控笔和触摸输入。

```tsx
import { useRef, useState } from 'react';
import { Portal, useClickOutside } from 'aideal-ui';

export default function DebugPanel() {
  const [open, set] = useState(false);
  const a = useRef<HTMLButtonElement>(null);
  const b = useRef<HTMLDivElement>(null);
  useClickOutside([a, b], () => set(false), open);
  return <>
    <button ref={a} onClick={() => set(x => !x)}>切换调试信息</button>
    <Portal open={open}>
      <div ref={b} style={{position:'fixed', bottom:16, right:16}}>
        订单 42 <button onClick={() => set(false)}>关闭</button>
      </div>
    </Portal>
  </>;
}
```

第二章留下的颜色问题也在这里解决。Portal 从 useConfig 读取变量、模式和方向，在新宿主内部再建一个作用域。container 缺省挂到 body，明确传 null 则等待目标挂载。服务端和客户端第一次渲染都返回空内容，避免在 Node 里访问 document；首屏必须展示的信息应保留在普通文档流里。示例假设宿主属于同一 document，跨 iframe 时需按 ownerDocument 分别注册监听器。

## 稳定引用为什么还要更新

把监听器放入空依赖 effect 会捕获第一次渲染的 props。每次创建新回调又会导致频繁解绑。useEvent 暴露稳定函数，转发给最近一次已提交的处理器。用布局 effect 更新 ref，避免一次未提交的渲染污染当前处理器。它适合事件阶段，不建议在渲染期调用。useResizeObserver 则返回 callback ref，当节点被替换时，状态变化触发旧观察器断开再观察新目标。只把普通 ref 放入依赖数组不会收到 current 变化通知。

执行 pnpm test tests/portal.test.tsx。分别点击面板、按钮、body 和卸载后的 body，只有第三次应触发回调。再用 renderToString 检查服务端结果，用不同 key 替换节点检查 disconnect 次数。焦点、键盘关闭和定位仍由上层组件提供，Portal 只解决挂载位置。

如果内容要淡出后再销毁，open 变为 false 就不能同步卸载。下一篇把退场和故障恢复的生命周期分别落实为组件。
