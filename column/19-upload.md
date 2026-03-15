# 19 · Upload 上传队列怎么限流，移除以后又怎么挡住迟到的成功回调

上一节的 Transfer 删除一条记录，只需从集合中移除它。现在为配送单上传签收凭证，用户先选了 A 和 B，发现 A 有误，立刻移除。B 开始上传后，A 的进度和完成消息却又回来了。更微妙的情况是，用户重新选择了同名文件。只检查文件名或数组下标，都可能把这次成功记到错误的行上。

## 先用不访问网络的适配器做实验

```tsx
import { Upload, type UploadRequest } from 'aideal-ui';
import 'aideal-ui/style.css';

function simulate({file, signal, onProgress}: UploadRequest) {
  return new Promise<string>((resolve, reject) => {
    let n = 0;
    const timer = setInterval(() => {
      n += 10;
      onProgress(n);
      if (n >= 100) {
        clearInterval(timer);
        resolve(file.name);
      }
    }, 300);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('已取消'));
    }, {once:true});
  });
}
export default function Proofs() {
  return <Upload multiple concurrency={1} maxCount={3}
    beforeUpload={file => file.size <= 2 * 1024 * 1024}
    onReject={(file,reason) => console.log(file.name, reason)}
    customRequest={simulate} />;
}
```

选择两个小文件。第一个进入上传状态，另一个应保持等待。第一条到 30% 时移除它，第二条应立即启动。把示例中监听 abort 的部分临时去掉，观察被移除的记录会不会再次出现。测试数据没有离开本机。

## 排队、执行和结算

对照 [Ant Design Upload 的接口](https://github.com/ant-design/ant-design/blob/5.24.5/components/upload/interface.ts) 以及 [状态更新逻辑](https://github.com/ant-design/ant-design/blob/5.24.5/components/upload/Upload.tsx)，我们保留多选、数量上限、进度、失败重试与传输适配器。当前 customRequest 返回 Promise。beforeUpload 是同步布尔判断，队列由组件拥有，onChange 交出一份只读快照。应用接收已完成记录的 response，表单不会再次通过原生 file 输入提交文件。

队列中每项都有独立 uid。pump 在运行数量小于并发上限时寻找第一个 queued 项，先登记 AbortController，再发布 uploading，最后调用传输函数。先登记才能覆盖适配器同步调用 onProgress 的情况。适配器即使同步抛错也会转到 error，释放名额并继续调度。失败记录保留原文件以供重试，因此占用 maxCount；拒绝加入的文件不占名额。

一次任务由 uid 和当前 controller 共同标识。移除时先删除映射，再调用 abort，避免同步的取消回调又写入旧数据。进度、成功、失败都要通过身份比较。重试保留 uid，却换一个 controller，上一轮迟到的进度也就无法改写它。表单重置和卸载时则逐项取消。若传输层无视取消请求，组件只能保证自己的活动槽位数量，无法替外部适配器停止实际请求。

## 验证取消与重试

```sh
pnpm test tests/controls-upload.test.tsx
pnpm check
```

测试保存每次任务的控制器和完成函数，自行决定先后顺序。删除 A 后手工调用旧进度与成功函数，onChange 的新增调用数应为零。第二条用例故意失败，再检查重试的信号身份。选择文件后把 input.value 清空，允许用户再次选择同一个文件。accept 只用于文件选择提示，服务端仍需校验文件和权限。分片合并、断点记录与恢复依赖后端协议，应放在上传适配器中。

到这里，配送单已经可以从填写字段走到附加凭证。回到订单列表，假如每页十条，删除第 31 条订单后，原来的第四页还应该存在吗？下一篇处理这个分页边界。
