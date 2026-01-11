# 01 · 从一个会在 Node 里报错的包开始，搭建 AiDeal UI

有一个很容易漏掉的故障。文档站能跑，测试全绿，业务方装上压缩包，服务端却在第一行 import 就报找不到模块。问题甚至可能与 React 毫无关系。第一篇先用一个不足十行的函数打通这条交付路径。等到表格和弹层加入时，我们仍然沿用同一条检查命令。

## 先画出使用者的边界

源码目录 src 只放运行时代码。测试和中文专栏都是仓库的产品，但下载一个按钮的用户无需安装测试运行器或整套文章。因此包的 files 只选 dist，文档站与测试在外面消费它。React 和 React DOM 同时出现在开发依赖和 peerDependencies 里。前者负责本地测试，后者要求应用提供兼容版本。本系列使用 React 19。复现时，以所检出章节的 package.json 和锁文件为准。

此时只有一个发布单元。先选单包，可以避免为一个很小的函数引入工作区版本同步和跨包构建顺序。等 AI 工具需要命令行依赖时，将它放在独立入口，防止 Node 的文件系统代码进入浏览器。

## 用一次真实调用约束第一个 API

按钮的基础类名始终保留，忙碌状态决定附加类名，最后给用户留下覆盖入口。传入对象、数字或 true 都没有约定好的语义，类型上直接拒绝。

```ts
import { cx } from 'aideal-ui';

function buttonClass(busy: boolean, custom?: string) {
  return cx('ai-button', busy && 'is-busy', custom);
}
console.log(buttonClass(false, 'checkout')); // ai-button checkout
```

src/cx.ts 只排除空白和缺省项，既不排序也不去重。测试特意传入重复的 x，防止后续重构偷偷改变返回值。注意类名排列顺序本身并不能决定 CSS 权重，覆盖策略还需要选择器设计。

## 复现开头的故障

father 生成 dist/esm 和 dist/cjs 两棵树。对同一个包名，exports.import 和 exports.require 分别选择它们。用文本编辑器对比 src/index.ts 和 dist/esm/index.js。前者可以写 './cx'，原生 ESM 加载器需要 './cx.js'。如果只给目录增加 type=module，保留无扩展名的相对路径，再用 Node 直接导入，就能看到解析失败。Vite 处理源码时会帮我们解析，因而只跑开发服务器会掩盖这个问题。

scripts/finish.mjs 用 TypeScript 解析顶层导入和再导出，检查相邻的 .js 或 /index.js 是否存在，从后往前替换说明符，同时处理声明文件。倒序替换可以保持前面节点的字符偏移不变。这个策略只覆盖当前的静态导入，未来若增加动态 import，必须先补对应的产物测试。CSS 另设子路径，Node 不会在服务端初始化时被迫执行样式文件。

## 从干净目录验证

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm pack
tar -tf aideal-ui-0.1.0-alpha.1.tgz
```

第一道关卡用 tsc 检查类型，第二道用 Vitest 验证函数行为。构建后 scripts/smoke.mjs 分别通过包名 import 和 require，执行同一条断言，再比较导出集合，并检查声明文件、样式入口。最后检查 tarball 清单，确认没有把源码测试和本机缓存误发出去。包内自引用仍然不能替代在另一个工程中安装 tarball，后面的发布章节会补上这个消费者测试。

下一篇会沿着 CSS 入口设计颜色、主题和配置的作用域。试想两个相邻的结算面板分别使用深色和浅色，修改 document 根节点就无法满足要求了。

延伸阅读见 [Node 包入口](https://nodejs.org/api/packages.html#package-entry-points) 和 [father 工程](https://github.com/umijs/father)。
