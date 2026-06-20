# 47 · 一次请求能切出多少种边界？用字节切分测试 SSE 和 StreamingText

上篇用会话 key 防止回复落错位置。这一篇把范围缩小到一条消息内部。如果一次读取恰好停在“你”字的第二个 UTF-8 字节，逐块解码就可能生成替换字符。即使碰巧没有拆开汉字，回车和换行也可能被分在两个块里。直接按两个换行字符切字符串，还会漏掉其他换行形式。

我们把处理分成三段。解码器把任意切开的字节还原成文本，事件解析器只产出完整事件，React 组件从已收到的文本快照中择时更新。这样读者在没有模型账号、没有密钥的情况下也能复现每个错误。

## 让字节边界由测试决定

```ts
import { createSSEParser } from 'aideal-ui';

const bytes = new TextEncoder().encode(
  'id: 7\r\nevent: token\r\ndata: 你🙂\r\ndata: 好\r\n\r\n'
);
const parser = createSSEParser();
const events = Array.from(bytes).flatMap(b => parser.push(Uint8Array.of(b)));
events.push(...parser.end());
console.log(events); // [{ id: '7', event: 'token', data: '你🙂\n好' }]
```

每次只交给解析器一个字节。断点放在 `src/ai/sse.ts` 的 finishLine 中，会观察到每个 CRLF 只结束一行。对照 [HTML 事件流解释规则](https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation) 和 [eventsource-parser](https://github.com/rexxars/eventsource-parser) 的增量处理，本实现保留 data、event 和 id。没有 HTTP 请求、retry 协议、重新连接和业务层 JSON 解析。需要自动重连时应另用完整客户端。

## 哪些状态必须跨块保留

- 每条流新建一个 TextDecoder。push 时传 stream 选项，end 时执行最后一次 decode。这样 UTF-8 残片保留在解码器内部，开头的 BOM 也由它处理。
- 遇到 CR 立即结束当前行，同时记住 afterCR。如果下一个字符恰好是 LF，就吃掉这个 LF，否则按新行继续。这比等待下一个块更适合只发送 CR 的流。
- 不完整的行按片段存入数组，结束时 join 一次。字段仅在第一个冒号处拆分，值开头至多移除一个空格。注释和未知字段不进入正文。
- 多个 data 字段用换行拼接。空行才触发派发，只有 event 没有 data 的记录不会产生消息，只有一行空 data 则会得到空字符串。id 遇到空值可以清空，有空字符的 id 忽略。
- 到达 EOF 时，没有空行终止的记录丢弃。end 后继续写入会抛错，调用方需要为新请求创建新的解析器。

默认每个事件最多计入 262144 个 UTF-16 码元，包括字段、注释和逻辑换行。CRLF 合计占一个换行。超限会抛出 RangeError 并关闭解析器，本次 push 未返回的事件也不会交付。该限制约束未完成的记录，单次传入的字节块、单块产出的消息数量以及整条回答仍需由传输层和产品分别限制。

## 显示速度不必追随每一次读取

[Ant Design X Bubble](https://x.ant.design/components/bubble/) 将流式状态和打字效果分开。我们选其中一个可独立测试的问题，控制文本节点的更新节奏。下面的计时线按 interval 为 20 毫秒演示。

| 时点 | 调用方传入 | 可见文本 |
| --- | --- | --- |
| 初次挂载 | a | a |
| 第 0 毫秒 | ab | a |
| 第 15 毫秒 | abc | a |
| 第 20 毫秒 | 没有新输入 | abc |
| 第 21 毫秒 | abcde，生成结束 | abcde |

`src/ai/StreamingText.tsx` 用 ref 保存最新文本。计时器依赖是否有待展示内容和间隔，传入新的文本不会不断重置计时。streaming 变成 false 时直接显示最终值。组件仍会随父层渲染，若上游本身计算昂贵，需要把合并操作前移到数据订阅处。更换消息时用 key 重置计时，防止新会话短暂显示旧答案。

```tsx
import { Markdown, StreamingText } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Reply(props: { id: string; text: string; busy: boolean }) {
  return props.busy
    ? <StreamingText key={props.id} text={props.text} streaming interval={48} />
    : <Markdown>{props.text}</Markdown>;
}
```

## 如何确认切分没有影响结果

```sh
pnpm exec vitest run tests/ai-streaming.test.tsx
pnpm check
```

测试遍历样本的每个两段切分点，再追加逐字节输入。假时钟测试专门在第 15 毫秒更新，若实现退化成每次重置定时器，验收会在第 20 毫秒失败。

现在我们有了完整消息和每次的增量。最后一篇把用户可见的检索、整理、完成或中止串起来，试一次中途取消。
