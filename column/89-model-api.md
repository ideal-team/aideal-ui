# 89 · 本地查不到合适的组件时，怎样让模型选型、写 TSX 并检查类型？

“收件人平时从通讯录里挑，临时访客即使从未出现过，也必须能保留手打的地址。”这句话里没有“邮箱”，也没有“自动补全”。把它粘贴到第 88 篇的检索框，结果为空。如果交给模型，能否找到合适的组件？

## 查组件一定要用模型吗？

上一篇的交接备注已经有了明确的组件名。输入 `Input.TextArea`，本地目录就能找到 `TextArea` 的属性表。开头这句需求却只交代了业务约束，得从“允许保留陌生地址”推断出要支持自由输入。因此，键入文字时始终先查本地目录。只有用户点击推荐或生成按钮，浏览器才会发出对应请求。

| 操作 | 发给模型的资料 | 拿到的结果 |
| --- | --- | --- |
| 在输入框中打字 | 无 | 当前版本的本地匹配结果 |
| 点击“让模型选组件” | 需求、组件名和简短用途 | 最多三个候选及理由 |
| 点击“生成代码” | 需求、所选组件的资料与示例 | 逐段返回的 TSX，随后由本机检查类型 |

看 `scripts/model-pick.mjs`。如果只让模型给本地已经命中的三个组件排序，开头这个例子就永远没有候选。因此我们给模型一份精简目录，把 106 个组件条目全部列出来。模型回答后，`parsePicks` 再按目录过滤，删除杜撰名称、重复条目和没有理由的结果。模型选错了，可以切换其他候选或恢复本地匹配。修改需求会取消旧请求并清空过期结果。

拿开头的原句在 DeepSeek-V3 上试了一次。模型把 AutoComplete 排在首位，同时推荐 Select，理由是它也能保留手动输入的地址。校验名字可以挡住不存在的组件，却无法保证理由正确。

对照 Select 的交互示例，搜索框只会过滤选项。我们把这条限制和 AutoComplete 允许保留新值的行为补进选型提示词。用同一句话再试，模型返回 AutoComplete 和 Mentions，去掉了 Select。普通收件人字段并不需要在正文中提及某人，所以这里仍然只选 AutoComplete。两次结果适合复现一次判断过程，不能据此估算准确率。

## 从一个能证伪的需求开始

打开“AI 接入”，输入“只能从现有部门中选一个，允许清空，研发部的编号是数字 0”。先选中 Select，再查看右侧提示词。这里有三个可以独立检验的条件。

| 条件 | 如何验收 |
| --- | --- |
| 已有部门中单选 | 选择值是一个键或 null，不能把数组交给单选重载 |
| 保留数字 0 | 选中研发部后仍显示 0，清空后才显示未选择 |
| 输入只用于检索 | 输入一个不存在的部门，不能创建新的编号 |

类型检查能发现第一行的值类型冲突。即使把展示逻辑错写成 `value || '未选择'`，这段代码仍可能通过编译。第二行和第三行要回到浏览器测，上一章的交互示例就是用来对照的。

## 让密钥只经过本地服务

```text
浏览器 → 本机 Node 服务 → 模型 API
  ↑          ↓
  └── 代码片段与最终检查结果 ← TypeScript
```

静态官网仍可独立打开，输入需求、筛选候选和复制提示词都在浏览器里完成。要调用模型，在安装好依赖的仓库根目录运行下面的命令。

```sh
pnpm docs:build
pnpm ai:serve
```

服务读取进程环境变量或仓库根目录下未纳入版本控制的 `.env.local`。可以参考 `.env.example`。如果已经有使用相同变量名的配置文件，可以只在 `.env.local` 里写 `AIDEAL_MODEL_ENV=/absolute/path/to/.env`，避免再复制一份密钥。修改配置后重启服务。

| 配置 | 用途 |
| --- | --- |
| SILICONFLOW_API_KEY | 只交给本机服务，用于上游鉴权 |
| SILICONFLOW_BASE_URL | 硅基流动接口地址，默认 `https://api.siliconflow.cn/v1` |
| DEFAULT_MODEL | 账号可用的对话模型名称 |

从终端输出的地址进入官网，确认页面显示了预期的模型名。点击“生成代码”会把需求以及所选组件的属性、用途、示例和验收要求发给模型服务商，可能产生费用。请用虚拟数据练习。不要把密钥写进浏览器代码，也不要把本机服务暴露到公网。

## 浏览器提交什么，服务端补充什么

在开发者工具的网络面板中观察请求。修改输入框时没有模型请求。点击推荐时，`POST /api/recommend` 只带 `task`。如果已经知道该用 Select，可以直接点击生成。此时 `POST /api/generate` 的正文应该类似这样。

```json
{ "component": "Select", "task": "只能从现有部门中选一个" }
```

`component` 取自第 88 篇检索结果的 `name`。例如搜的是 `Input.TextArea`，这里就传 `TextArea`。服务端根据名字查构建时的 `components.json`，找不到组件就拒绝请求。官网和服务端调用同一个提示词函数，保留单选与多选的分组。模型名、上游地址和身份凭据均由服务端决定。

服务端还会交代这段代码将怎样被使用。调用方只写 `<Demo />`，因此模型要在一个 TSX 文件中默认导出同步函数组件，自己准备示例数据和回调。比如按钮文档里的 `Checkout` 需要业务方传入 `save`，生成独立演示时，就得在外层组件里提供模拟保存函数。这样既能保留业务组件的必填属性，又能独立运行最外层示例。

为什么要检查请求来源？其他网页也能尝试访问本机端口。服务只监听回环地址，校验 Host、Origin 和 JSON 请求格式，同时限制正文大小和并发。它没有为多人部署提供账号、额度和审计。静态托管仍只提供本地检索和文档。

## 一次读取拿到的可能只是半个汉字

[硅基流动对话接口](https://docs.siliconflow.cn/docs/api/chat-completions-post)支持流式响应。上游发来的是 SSE。一次网络读取可能恰好停在 UTF-8 字符中间，也可能同时收到多个事件。打开 `scripts/model-stream.mjs`，先看解码器如何保留未完成的字节，再看事件分隔符如何把残片留给下一次读取。

服务只取回答正文，转换成逐行 JSON。浏览器也要按完整行解析。下面为了讲清协议，省略了中间的大部分代码。

```text
{"delta":"import "}
{"delta":"{ Select }"}
{"done":true,"code":"完整 TSX 内容","diagnostics":[]}
```

只有结束帧带有检查结果。请求被取消、连接意外断开或输出达到长度上限，都不能把最后一段残缺的代码标成通过。生成过程中切换组件试试看。第 48 篇的 `useTextStream` 会让旧任务失效，服务端收到断开信号后也会取消上游请求。取消无法撤销已经产生的用量。

## 为什么要给模型的代码写一个调用方？

用交接备注做一次实验。下面这段代码随专栏一起构建，打开本篇的交互示例，输入三行文字，再加到六行。输入框应当从两行开始增高，到五行后出现内部滚动。删掉内容，再看它能否缩回两行。

```tsx
import { useId } from 'react';
import { Input } from 'aideal-ui';
import 'aideal-ui/style.css';

const rows = { minRows: 2, maxRows: 5 } as const;

export default function Handover() {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>交接备注</label>
      <Input.TextArea id={id} autoSize={rows} />
    </div>
  );
}
```

现在只把 `export default function Handover()` 改成 `export function Handover()`。单独编译这个文件，TypeScript 仍然接受它。具名导出完全合法，直到另一个文件尝试默认导入，编译器才知道双方的约定对不上。

`scripts/check-generated.mjs` 把模型返回的文本放进内存中的 `Preview.tsx`，再建一个 `Mount.tsx`。把两个文件交给同一个 TypeScript 编译程序，它就能同时检查组件实现和调用方式。下面摘出调用方最关键的两行。

```tsx
import Demo from './Preview';
const element = <Demo />;
```

第一行要求文件有默认导出。第二行把导出值当作 JSX 组件，且没有传入任何属性。默认导出数字、直接导出一个已经创建好的 JSX 元素、要求调用方传入必填的 `id`，都会在这里暴露出来。这里的 `Demo` 是导入时取的本地名字，原文件中的函数仍然可以叫 `Handover`。

这个浏览器示例还要求组件同步返回渲染结果。检查器用 `ReturnType<typeof Demo>` 取出返回类型，如果该类型满足 `PromiseLike<unknown>`，就提示使用同步函数组件。遇到 `memo` 等包装时，还会沿着声明查看渲染函数本身有没有 `async` 修饰符。保存按钮的点击回调仍然可以写成 `async`，因为用户点击按钮时，组件已经渲染出来了。

## 怎样确认用到的就是选中的组件？

假设在官网选中了 `TextArea`，上面的示例里却写着 `<Input.TextArea />`。按字符串寻找 `<TextArea` 会漏掉它。反过来，文件里也可能有一个同名的本地函数，甚至只有一行从未使用的 `const sample = <Input.TextArea />`。

检查器从默认导出出发，沿着当前文件中的变量和辅助函数查找 JSX 标签，再让 TypeScript 查出标签所指的声明。沿着 `Input` 可以追到 `aideal-ui` 的导入，接着用第 88 篇的 `scripts/component-members.mjs` 把 `Input.TextArea` 对应到 `TextArea`。即使把导入写成 `import { Input as Field } from 'aideal-ui'`，也能从 `<Field.TextArea />` 找到相同的导出。

这也解释了为什么要共用那张表。检索时，用户可以输入小写的 `input.textarea`。检查 TSX 时，属性名必须遵守真实声明的大小写。两处都指向同一份组件资料，允许的写法由各自的使用场景决定。

## 离线重放一次检查

在仓库根目录运行 `pnpm docs:build`。构建脚本会把本篇的交互示例提取到 `.generated/demos/C89.tsx`。下面的命令只改变传给检查器的字符串，保留磁盘上的原文件。

```sh
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs';
import { checkGenerated } from './scripts/check-generated.mjs';

const code = readFileSync('.generated/demos/C89.tsx', 'utf8');
const named = code.replace('export default', 'export');
const cases = [
  ['原样', code],
  ['只有具名导出', named],
  ['导出数字', named + '\nexport default 1;'],
  ['要求传参', code.replace('Handover()', 'Handover(p: { id: string })')],
  ['另一个入口', named + '\nexport default () => <div />;'],
];
for (const [label, source] of cases) {
  const { diagnostics } = checkGenerated(source, 'TextArea');
  console.log(label, diagnostics[0] ?? '通过');
}
JS
```

只有第一组通过。中间三组都提示检查默认导出和必填属性。最后一组的 `<Demo />` 可以直接使用，检查器却会提示在默认导出的组件中使用 `TextArea`。此时文件里的 `Handover` 仍然完整，新的入口却只返回了一个空的 `div`。

## “类型检查通过”能保证什么？

实际服务把检查放在独立工作线程里，使用当前包构建出的 `dist/esm/index.d.ts`。生成文件只允许从 `react`、`aideal-ui` 和 `aideal-ui/style.css` 静态导入。检查器拒绝显式 `any`、`declare`、忽略类型错误的指令，以及 `as const` 以外的类型断言。示例中的 `as const` 让 TypeScript 保留了 2 和 5 这两个字面量类型。

服务端不执行生成代码，浏览器只把它当作文本展示。读者在官网操作的是随专栏构建的示例。模型提示词要求禁止网络请求，但通过类型检查的代码仍可能调用 `fetch`。复制到业务项目之前，还要检查它访问了哪些数据、触发了哪些操作。

再看部门字段。`mode="multiple"` 配合 `value={0}` 会触发重载错误，改成 `value={[0]}` 就满足了多选声明。需求只允许单选，此时应该去掉 `mode`，保留单个值。静态检查也无法保证某个条件分支在用户操作时一定会出现。

这次实际生成的单选框把状态声明为 `TreeKey | null`，用了 `selectedDept !== null`，类型检查通过了。继续看输出区域，它展示的是查到的部门名称“研发部 (00)”。如果验收要求是单独显示数字编号，就要把输出表达式改成 `selectedDept ?? '未选择'`。再走一遍“选中研发部、清空、重新选中”，才知道用户能不能看到正确的编号。

## 把检查放进自动化测试

```sh
pnpm docs:build
pnpm test:model
pnpm e2e
```

协议测试把中文和 JSON 切成大小不一的字节块，再模拟错误响应和中途断开。浏览器测试使用本机模拟服务，检查首段内容能否及时显示、取消后是否还有旧结果、诊断能否读到。自动化验证不依赖真实密钥。

要比较两个模型，可以固定输入与组件版本，分别记录首次生成能否通过类型检查、能否保留编号 0、清除后是否回到空状态。中断和超时要单独记录。一次生成成功只说明这一份输出通过了对应检查。
