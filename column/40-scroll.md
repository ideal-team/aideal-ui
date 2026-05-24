# 40 · XScroll 实战，滚动到底触发了三次请求怎么办

上篇让标签换行，日志里的时间戳却要一行对齐。项目早期的 XScroll 原型已经分了容器和内容层。真正接入订单日志时，我们先删掉手动模拟滚动条的想法。原生 overflow 保留触摸板惯性、键盘操作和浏览器滚动位置。XScroll 负责轴向与焦点，ResizeObserver 处理容器宽度变化，InfiniteScroll 决定什么时候申请下一批。

## 不用 window.resize 猜容器大小

参考 [rc-resize-observer](https://github.com/react-component/resize-observer) 对元素尺寸的观察，以及 [Ant Design List](https://ant.design/components/list/) 的 loadMore 思路。侧栏收缩时窗口宽度不变，依赖 window.resize 的表格不会重新计算。我们观察一个真实 div 的 contentRect，同时用 ref 保留最近的回调。回调改写目标宽度可能触发下一轮测量，最好用测量值决定子节点渲染，不要盲目给自己加宽一像素。原生接口不存在时组件保留内容，跳过测量。

## 用一个可取消的请求占住入口

```tsx
import { useState } from 'react';
import { InfiniteScroll } from 'aideal-ui';

export default function Log() {
  const [lines, set] = useState<string[]>([]);
  return <InfiniteScroll label="订单日志" style={{height: 190}}
    hasMore={lines.length < 100}
    loadMore={async signal => {
      const offset = lines.length;
      await new Promise(resolve => setTimeout(resolve, 350));
      if (!signal.aborted) set(old => old.concat(
        Array.from({length: 20}, (_, i) => '日志 ' + (offset + i + 1))
      ));
    }}>
    {lines.map(x => <div key={x}>{x}</div>)}
  </InfiniteScroll>;
}
```

当 scrollHeight 为 600、clientHeight 为 200、scrollTop 为 380，底部还差 20 像素，进入默认 64 像素阈值。用小于等于可以覆盖带小数的滚动位置。连续 scroll 事件可能都读到上一次渲染的 idle，因此进入异步函数后先同步设置 active.current，再更新视觉状态。终于收到响应时，只有当前控制器能解除自己的锁。

卸载会 abort，但它不能强行终止不读取信号的业务函数。真实请求把信号传给 fetch，更新缓存前仍需检查结果对应的查询条件。切换订单可用订单 ID 作 key 重新挂载，让旧请求失效。组件不控制数据去重和服务端游标。加载失败后自动触发暂停，只允许显式重试。首屏不足一页时没有滚动事件，保留按钮也让键盘用户能继续加载。

## 给事件风暴写反例

执行 pnpm test tests/scroll.test.tsx。先固定视口数据，在距离底部一百像素时断言零次，再进入阈值连续发两次事件，断言同一个未完成请求只创建一次。最后卸载并检查 signal.aborted。第二个用例模拟失败后滚动，确保页面不会持续重试。长时间加载会积累 DOM，需要复用前面的 VirtualList 限制渲染窗口，滚动触发和虚拟化分别解决请求次数与节点数量。

几个章节都出现了 ref 保存回调、卸载清理和判断事件归属。下一篇提取这些能力，同时验证 Portal 中“组件的父级”和“元素的父级”并不总是一致。
