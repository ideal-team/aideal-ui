# 48 · 停止以后为什么还能收到旧答案？把任务进度和取消写成可测试的协议

上一篇处理了字节切分。现在考虑一条时序。检索 A 已返回半条内容，用户停止生成，马上开始 B。A 的网络请求确实收到了取消信号，可它在此之前已经排了一个回调。这个回调还会走到 React 吗？如果 A 的 finally 清空了当前控制器，又是谁在负责 B 的停止按钮？

本篇用 useTextStream 管一个活动任务，用 ThoughtChain 展示用户能核实的任务状态。界面只呈现公开操作和结果摘要，如“查询完成，命中两份资料”。模型内部推理、密钥、原始异常和未授权文档不属于这份展示协议。

## 测试里的时间轴

| 顺序 | 操作 | 要维持的条件 |
| --- | --- | --- |
| 1 | 开始 A，收到前半段 | 文本属于 A |
| 2 | 开始 B | A 收到 abort，展示区清空 |
| 3 | A 又追加内容，随后失败 | B 仍在运行，界面没有 A 的残片 |
| 4 | B 连续追加两次 | 两段必须按顺序拼接 |
| 5 | B 完成，又收到延迟回调 | 最终文本不再变化 |

打开 `src/ai/useTextStream.ts`。start 先安装新控制器，随后中止旧控制器。这样旧任务的同步 abort 监听器也能看见自己已过期。追加、成功、失败和 finally 都检查控制器身份。取消时先摘掉活动引用再发信号，用户仍能阅读已经完成的部分。React 的函数式状态更新保证同一批次内两个 append 都基于最近结果。

中止信号只表达请求。生产者必须自行停止读取、解绑监听、清理定时器。hook 的身份比较负责挡住漏网回调，无法替不合作的生产者释放资源。同一 hook 同时保留一份回答。切换会话时用会话 key 重挂载，或由应用另建按会话隔离的任务管理器。

## 直接运行一个本地任务

```tsx
import { useState } from 'react';
import {
  Bubble, Markdown, Sender, StreamingText, ThoughtChain, useTextStream,
  type TextProducer,
} from 'aideal-ui';
import 'aideal-ui/style.css';

const local: TextProducer = async (query, signal, append) => {
  const docs = ['Button 支持 loading', 'Sender 支持停止生成'];
  const matches = docs.filter(line => line.includes(query.trim()));
  const chunks = ['本地资料共 ' + docs.length + ' 条。\n',
    '匹配 ' + matches.length + ' 条。\n', ...matches];
  for (const chunk of chunks) {
    if (signal.aborted) return;
    await new Promise<void>(resolve => {
      const timer = setTimeout(finish, 600);
      function finish() {
        clearTimeout(timer);
        signal.removeEventListener('abort', finish);
        resolve();
      }
      signal.addEventListener('abort', finish, { once: true });
    });
    if (signal.aborted) return;
    append(chunk + '\n');
  }
};

export default function Lookup() {
  const [draft, setDraft] = useState('Button');
  const task = useTextStream(local);
  const busy = task.status === 'running';
  return <>
    {task.status !== 'idle' && <ThoughtChain items={[
      { key: 'lookup', title: '检索本地资料', status: task.status,
        content: '仅检索当前页面内的两条说明' },
    ]} />}
    <Bubble loading={busy} content={busy
      ? <StreamingText key={task.requestId} text={task.text} streaming />
      : <Markdown>{task.text}</Markdown>} />
    <Sender value={draft} onChange={setDraft} onSubmit={task.start}
      loading={busy} onCancel={task.cancel} />
  </>;
}
```

输入 Button，等第一行出现后停止，改成 Sender 再发送。最后一条应只显示 Sender 的匹配结果。例子在内存里按大小写匹配，延迟只为复现取消时机。若换成上一章的 SSE，生产者为每次调用新建解析器，只把当前协议允许的事件交给 append，再按业务定义的结束条件返回。

## 展开与运行是两种独立状态

参考 [Ant Design X ThoughtChain](https://x.ant.design/components/thought-chain/) 的 items 和 expandedKeys，`src/ai/ThoughtChain.tsx` 把步骤放在有序列表里。处于 running 的步骤通过 aria-current 标记，所有状态都有文字。提供 content 才生成展开按钮。展开状态按步骤 key 保存，重排时保持。传入 expandedKeys 后，onExpand 仅汇报候选数组。隐藏内容仍挂载，不适合直接塞入大量未分页结果。折叠不能作为数据保密措施。

## 让竞争条件可重复

```sh
pnpm exec vitest run tests/ai-thought-chain.test.tsx
pnpm check
```

测试把每次调用的 signal、append、resolve 和 reject 存起来，直接指定 A、B 的完成次序，不依赖实际网速。试着把 finally 里的身份检查删掉，旧请求结束就会让新请求失去控制器，最后的文本断言会失败。

至此，AI 交互部分形成一个可离线运行的闭环。上线前还要在应用层验证身份与配额、真实传输协议、总响应长度、失败重试与日志脱敏，并在目标浏览器核对键盘和读屏反馈。
