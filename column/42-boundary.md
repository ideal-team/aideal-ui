# 42 · 先淡出还是先销毁？把动画中断和渲染故障圈在一张卡片内

上一章的 Portal 在 open 变为 false 时直接清空内容。现在试着给预览卡加淡出动画。节点已经被 React 移除了，CSS 没有任何像素可画。把销毁推迟 180 毫秒也有问题，用户在第 90 毫秒重新打开，旧定时器可能把刚打开的内容移除。

## 分离可见意图与保留状态

参考 [rc-motion](https://github.com/react-component/motion) 的进入和退出阶段，以及 [Ant Design Alert.ErrorBoundary](https://github.com/ant-design/ant-design/blob/master/components/alert/ErrorBoundary.tsx) 的局部降级思路。Transition 用 open 表达外部意图，用 mounted 记录还需要保留的子树。退场时先设置 inert，避免 Tab 进入正在消失的区域，再安排清理。effect 的返回函数取消本轮任务。即使父层每次创建新 afterLeave，定时器也不应从头开始，所以另外保存回调。

```tsx
import { useState } from 'react';
import { ErrorBoundary, Transition, Button } from 'aideal-ui';
function Preview({ body }: { body: string }) {
  const data = JSON.parse(body);
  return <p>{String(data.title)}</p>;
}
export default function CardDemo() {
  const [open, set] = useState(true);
  const [body, replace] = useState('{');
  return <>
    <Button onClick={() => set(x => !x)}>切换预览</Button>
    <Transition open={open}>
      <ErrorBoundary resetKey={body} fallback={() =>
        <Button onClick={() => replace('{"title":"已恢复"}')}>加载示例</Button>}>
        <Preview body={body} />
      </ErrorBoundary>
    </Transition>
  </>;
}
```

示例故意解析半个 JSON，第一次应看到恢复按钮。更换内容后 resetKey 变化，让边界重新尝试渲染。如果无条件在每次更新时清除错误，坏数据会不断触发异常。业务上建议使用消息 ID 和修订号当作 resetKey，避免拿一整段大文本作身份。页面的导航、搜索栏与输入框应放在这道边界之外。

## 两条不能混淆的恢复路径

错误边界捕获后代渲染和生命周期里的错误。点击回调里的异常和普通异步请求失败，要在对应任务中处理。fallback 自己抛错也需要更外层兜底。onError 可用于记录组件栈，不应直接向用户展示原始服务端错误和隐私数据。SSR 失败仍需由服务端渲染框架处理。

动画以传入毫秒数作为退场期限，不依赖 animationend 一定触发。减少动态效果时 CSS 停用动画，JS 使用零延迟任务释放子树。它是轻量的淡入淡出组件，不能保持反向播放时的精确进度。若与 Portal 同用，应让 Portal 在退场期间保持挂载。

执行 pnpm test tests/boundary.test.tsx，先关闭再立刻打开，推进超过原时长，afterLeave 调用次数应为零。第二条用例在相同 key 下更换数据，确认不会悄悄重试，随后更换 key 恢复。下一篇把预览卡换成模型回复。即使渲染没有抛异常，一段看似正常的 HTML 也可能引发意料外的行为。
