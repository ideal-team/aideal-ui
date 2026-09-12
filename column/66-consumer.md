# 66 · 官网能下单，为什么业务项目还编译不过？把压缩包装进一个干净的 React 项目

上一章在真实浏览器里走完了订单工作台。搜索、创建订单、查询结果都能跑通。现在换一个身份。你维护的业务项目拿到了同事打出来的 tgz，用 TypeScript 检查，第一处失败落在组件库生成的声明文件里。

我们这次确实遇到了这样一处错误。还记得输入框那一篇吗？Input 和 TextArea 共用了一组泛型属性。仓库内的源代码检查通过了，到了另一个项目却出现下面的输出。

```text
node_modules/aideal-ui/dist/esm/controls/Input.d.ts
TS2304: Cannot find name 'E'.
```

读者即使只在页面上放了一个按钮，也可能碰到这条报错。因为入口再导出了整个输入模块，TypeScript 会继续检查声明依赖。第一篇做的包内自引用测试当时验证了运行时入口和声明文件的存在。现在还得检验声明文件的内容。

## 先复现一次真实消费

在当前章的提交上使用 Node 22.21、pnpm 10.23.0 和 Node 随附的 npm。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm consumer
```

最后一条调用 scripts/consumer.mjs。脚本先通过 [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) 生成压缩包，检查名称、版本、许可证和不应随包分发的目录。它指定输出目录并解析 JSON 返回值。即使项目里留着昨天的 tgz，也不会靠通配符抓错文件。pack 使用 --ignore-scripts，构建由前一条命令完成。因此修改源码后需要重新运行 pnpm build 或 pnpm check。

接下来在系统临时目录建一个独立的消费项目，用 [npm install](https://docs.npmjs.com/cli/v11/commands/npm-install/) 安装刚刚生成的 tgz。脚本检查安装后的 aideal-ui 确实是一个目录，防止误用了指回仓库的软链接。运行时依赖按 package.json 的 dependencies 从本地提供，React、React DOM 和类型包由测试宿主链接进来，版本跟随锁文件。缓存和测试工程都在临时目录，结束或断言失败时执行清理。

这里刻意将安装限定为离线模式。这样能检验压缩包的边界，不能证明 npm 上有这个版本、所有安装器都会自动解决同伴依赖，或生产项目里任何一组 React 版本都能工作。若将来新增带复杂依赖树的运行时包，还要扩充离线夹具，另跑联网安装矩阵。

## 把一个泄漏的泛型变成回归测试

打开 src/controls/Input.tsx。内部 TextOptions 的 E 表示键盘事件来自哪一种 DOM 元素。生成声明时，原来的推断结果把 TextArea 的一段属性展开成了包含 `keyof TextOptions<E>` 的结构，但这个位置已经没有 E 的定义。Input.TextArea 再引用它，错误出现了两处。

本章给公开导出写明类型，内部仍用原来的 forwardRef 逻辑。TextArea 的声明直接引用 TextAreaProps，复合组件的静态成员引用 typeof TextArea，避免让输出工具猜测如何重新拼出泛型。

```ts
export declare const TextArea: React.ForwardRefExoticComponent<
  TextAreaProps & React.RefAttributes<HTMLTextAreaElement>
>;
export declare const Input: React.ForwardRefExoticComponent<
  InputProps & React.RefAttributes<HTMLInputElement>
> & { TextArea: typeof TextArea };
```

上面是生成目标的声明形式，完整实现和输入法处理都保留在源文件中。临时项目通过 [NodeNext 模块解析](https://www.typescriptlang.org/tsconfig/moduleResolution.html) 编译自己的 consumer.tsx，开启 strict，保留对声明文件的检查。试着把下面几条断言拆开看。

- 链接按钮接收锚点引用，Input.TextArea 的事件能读取 currentTarget.rows。
- Table 的数据字段存在，Sender 的回调收到字符串。
- 把提交动作交给链接按钮，或给表格列填入不存在的字段，都必须报错。若类型退化为 any，原来的 @ts-expect-error 就会变成未使用的指令，测试同样失败。

## 为什么还要渲染一次二维码

同一个 Node 进程分别通过 import 和 require 加载包。脚本除了比较公开名称，还核对两种加载路径确实命中不同的产物，比较 components.json 的导出清单和版本号，并通过包子路径读取 llms.txt 和 llms-full.txt。接着用 [renderToStaticMarkup](https://react.dev/reference/react-dom/server/renderToStaticMarkup) 验证深色配置、忙碌按钮、气泡文本转义与二维码 SVG。

开发这条测试时，曾从另一个工具目录软链接二维码依赖。链接保留了工具目录中的另一份 React 实例，渲染器却由测试宿主提供。只导入组件没有问题，一渲染二维码就会在 useMemo 处失败。关键在于两边解析到的模块是否相同，即便版本号相同也要检查。脚本用 --install-links=true 将 file 形式提供的运行时依赖真正安装进消费项目，同时让渲染器与各组件共享宿主提供的 React。这种差异解释了为什么只比较导出名称还不够。

## 用假故障校准 CSS 检查

最后用 Vite 编译只引入 aideal-ui/style.css 的入口，在内存里检查 CSS。试验时我在临时副本中清空了编译后的 button.css。第一次测试居然通过了。原来浮层样式里有一条 `.ai-actions > button:not(.ai-btn)`，只搜索 .ai-btn 这个字符串就能命中。

现在检查按钮选择器自己的规则块里是否包含 --btn-label 声明，还检查表格滚动容器、输入发送区与主色变量。重复同一个破坏实验，消费测试会报告 Missing CSS。实验结束后重新构建，恢复产物。这些检查关心有代表性的规则是否进入包，颜色、布局与交互仍交给上一章的浏览器用例。

到此，我们能够独立回答两个问题。网站中的工作台能否使用，和用户拿到的压缩包能否使用。下一篇将这两份证据放进同一次持续集成任务，并把“允许下载检查”和“允许发布官网”的权限分开。
