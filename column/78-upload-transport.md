# 78 · Upload 进度到 100% 后，为什么还会收到 503？

上一章里，配送员拖动运费区间，看到的预览、确认的条件和表单最终提交的值可以不同。签收时还会遇到一个更容易误判的数字。凭证的进度条已经走满，服务端却在生成回执时失败。如果页面此时已经把订单改成“已签收”，下一次重试可能会产生两份凭证。

第 19 篇用自定义适配器练习了排队、限流和取消。本篇保留那套 Promise 接口，增加用 XMLHttpRequest 传输文件的路径。先制造一次进度走满后的失败，再把浏览器发出的请求拆开检查。

## 让提交结果比进度晚一秒

这个示例不访问网络。任选一个小于 2 MiB 的测试文本文件。进度到达 100% 后，留意“已确认”是否仍为 0。等到出现“失败”，再用键盘按下“重试”。

```tsx
import { useRef, useState } from 'react';
import { Upload } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function ReceiptUpload() {
  const attempted = useRef(new WeakSet<File>());
  const [done, setDone] = useState(0);
  return <>
    <p>本地演示，每份凭证第一次都会失败。已确认 {done} 份。</p>
    <Upload multiple concurrency={1} maxCount={3} maxSize={2 * 1024 * 1024}
      label="签收凭证" accept=".txt,.pdf,image/*"
      beforeUpload={async file => file.size > 0}
      onChange={files => setDone(files.filter(x => x.status === 'done').length)}
      customRequest={({file, onProgress, onSuccess, onError}) => {
        let step = 0;
        const timer = window.setInterval(() => {
          step += 1;
          if (step <= 4) onProgress({percent: step * 25});
          if (step < 8) return;
          window.clearInterval(timer);
          if (attempted.current.has(file)) onSuccess({receipt: 'R-17'});
          else {
            attempted.current.add(file);
            onError(new Error('模拟 503'));
          }
        }, 250);
        return {abort: () => window.clearInterval(timer)};
      }}
    />
  </>;
}
```

这次重试沿用同一个 File，因此 WeakSet 可以认出它。重新打开文件框选择同名文件，浏览器可以给出新对象。实际业务应由后端约定凭证编号或幂等键，尤其要考虑文件已经写入、回执却在网络上丢失的情况。

## 把请求拆成三个时间点

参考 [Ant Design Upload 的参数](https://ant.design/components/upload/)、[AjaxUploader 每个文件的准备过程](https://github.com/react-component/upload/blob/master/src/AjaxUploader.tsx)和[默认请求实现](https://github.com/react-component/upload/blob/master/src/request.ts)。本库有自己的队列和 onChange 快照，适配器也可以继续只接收 file、signal 和数字进度。

| 时间点 | 能确定的事实 | 仍需等待 |
| --- | --- | --- |
| 选择结束 | 拿到了 File 对象 | 类型、大小、业务规则和队列名额 |
| xhr.upload 的进度达到 100% | 这次请求体的上传进度已经走满 | 服务端的 HTTP 响应 |
| xhr.onload 到达 | 已经有响应和状态码 | 业务系统可能还有扫描、转码或入账步骤 |

打开 src/controls/uploadTransport.ts。只有当 lengthComputable 为真且 total 大于 0 时才计算 loaded / total。请求体还可能包含订单号和其他字段，因此分母直接用本次事件的 total。即使进度先到 100%，状态仍保留 uploading。收到 2xx 才转为 done，响应能解析成 JSON 就保留解析值，其他响应保留文本。503 会把状态码和响应交给 error，界面只显示失败与重试。

这里的 done 表示 HTTP 层接受了请求。若服务端约定 HTTP 200 配合业务错误码，或用 202 表示异步受理，调用方要继续检查回执。需要改变成功条件时可通过 customRequest 适配后端协议。

## 在自己的接口上启用真实传输

以下片段供接入方填入已经授权的地址。官网仍运行前一个本地示例。未设置 action 和 customRequest 时选择框禁用，同时设置时由 customRequest 接管传输。内置请求只接受 HTTP 或 HTTPS 地址。

```tsx
import { Upload } from 'aideal-ui';

function SignedProof({ endpoint, order }: { endpoint: string; order: string }) {
  return <Upload action={endpoint} name="receipt" method="post"
    data={{order, tags: ['delivery', 'signed']}}
    timeout={30000} maxSize={2 * 1024 * 1024}
    accept=".pdf,image/*" />;
}
```

name 指定 multipart 文件字段名，默认是 file。数组按多个同名的 tags[] 发送。这里的 POST、PUT、PATCH 都发送 FormData。对象存储若要求直接 PUT 二进制内容，需要另写适配器。按 [MDN 对 FormData 边界的说明](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects)，内置传输跳过手写的 Content-Type，让浏览器生成与请求体匹配的 boundary。

跨域使用时还应检查浏览器的 OPTIONS 请求。[监听上传进度会触发跨域预检](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/upload)。withCredentials 默认关闭，它[不会改变同源请求的凭证行为](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/withCredentials)。这里的 timeout 以毫秒计，从 XHR 请求阶段生效。排队、校验和自定义适配器的超时需要分别处理。

## 排队期间切换订单，文件应该发给谁

假设同时选择 A、B，并发上限设为 1。A 还在发送，父组件就把当前订单从 17 切到 18。若 B 等到出队才直接读取最新 props，它会拿到 18 的上传地址。为此，选择时保存当时的传输配置，包括请求头、附加字段和数组的副本。需要短期签名时可以把 action 或 data 写成函数，每次发起和重试都用 file、signal 重新求值。函数内部也必须使用正确的订单上下文。

还有两道与时间有关的检查。

- 第 19 篇的 accept 只提示文件选择器。本次在入队前再次匹配扩展名、MIME 类型或通配类型，并检查字节上限。beforeUpload 可以返回 Promise。连续打开两次文件框时，按选择顺序等待校验，防止第二批抢走第一批的最后一个名额。重置或卸载会让尚未完成的校验失效。客户端检查用于尽早提示，服务端仍应独立验证权限和文件内容。
- 移除先注销当前 uid 对应的控制器，再中止信号和底层请求。重试保留 uid，重新创建控制器。旧请求即使晚到，也不会改写新一轮状态。适配器可返回 Promise，或者通过 onSuccess、onError 结算并返回带 abort 的对象。两种信号同时出现时只接受第一次结算。实际使用只选一种完成方式。

## 怎么证明文件真的按约定发出去了

```sh
pnpm test tests/controls-upload.test.tsx tests/controls-upload-transport.test.tsx
pnpm typecheck
pnpm build
pnpm demos
```

先看 tests/controls-upload-transport.test.tsx 的第一条。测试在 127.0.0.1 申请临时端口，接收一个只有 5 字节的文本文件。从收到的请求头取出 boundary，再核对文件字段、两份 tags[]、订单号和自定义请求头。服务端返回 201 与 JSON 回执，最后检查 onChange 快照中的 response。测试结束时关闭监听。

其余用例用可控的 XHR 主动制造超时、网络失败、503 和迟到的完成事件。在 Chrome 的窄屏暗色和桌面浅色下还检查了超限提示、进度、失败、重试与移除。按下重试后焦点留在这一行的移除按钮。删除最后一项后焦点回到文件选择框。用键盘走一遍这条路径，能发现单看网络面板看不到的问题。

凭证传输完成后，配送员会回到订单列表。订单多到无法一次渲染时，业务方仍希望传入一组数据和一个行渲染函数。下一篇把已有虚拟列表接到 Listy 风格的数据与行渲染接口。
