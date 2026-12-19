# 86 · 把组件包交给另一个 React 项目，怎样验收一次真实安装？

上一篇用 Table 管理按条件筛选的订单。现在换一个角色。你在做配送工作台，手里有一份组件包，需要让客服选择多个发货仓、设置运费范围、确认订单，最后按评分整理今日订单。验收的起点是业务项目自己的 package.json。

本篇的可运行项目在 examples/consumer。它使用 React 19.3.1、TypeScript 严格模式和 Vite。我们将从三个层面取证。包管理器告诉我们装进了什么文件，编译器告诉我们调用方可以传什么值，浏览器告诉我们客户实际能完成什么操作。

## 从干净的目录开始

在组件库根目录打开终端，使用 Node 22、pnpm 和 npm。下面的命令适用于 macOS 和 Linux。它把应用模板和压缩包放到单独的临时目录，保留生成的锁文件，方便第二次用 npm ci 重建环境。

```sh
pnpm install --frozen-lockfile
pnpm check
APP=$(mktemp -d)
cp -R examples/consumer/. "$APP/"
mkdir "$APP/demos"
cp .generated/demos/api-*.tsx .generated/demos/components.tsx "$APP/demos/"
npm pack --ignore-scripts --pack-destination "$APP"
cd "$APP"
npm install --include=dev ./aideal-ui-*.tgz
npm ls aideal-ui react react-dom
npm run verify
npm run samples
```

打包前的 pnpm check 已经构建产物，所以这里跳过重复构建。浏览器测试使用本机 Chrome。需要指定可执行文件时，可以给 npm run verify 设置 CHROME_PATH。运行 npm run dev 可以自行体验表单。

## 最低支持版本能读懂声明文件吗？

组件库声明支持从 React 19.2.3 开始的 19.x。只在 19.3.1 项目里安装一次，发现不了类型定义跨版本的问题。以 Typography.Title 为例，它用 React.createElement 创建不同级别的标题。让编译器推断返回类型时，生成的 text.d.ts 可能展开数百行 HTML 属性，把新版 ChangeEventHandler 的第二个类型参数和 SubmitEventHandler 也写进去。年初的 @types/react 19.2.7 读不懂这些类型，即使业务页面没用过标题，严格编译也会失败。

打开 src/surface/text.tsx。给 Title 标注 React.JSX.Element，声明中就只需要保留调用方关心的返回类型。scripts/consumer.mjs 还会检查普通的 h2 元素能否赋给这个返回类型，避免它再次要求一个额外的 ref。

留在上面创建的独立项目目录，先保存第一轮的锁文件、artifacts 和 samples-result.json，再按下面的命令用同一个压缩包切换到最低版本。verify.mjs 会对照应用声明的精确版本检查实际安装的 React 和 React DOM。两轮都保持 skipLibCheck 为 false，才能同时检查业务代码和组件包声明。

```sh
npm pkg set dependencies.react=19.2.3 dependencies.react-dom=19.2.3
npm pkg set devDependencies.@types/react=19.2.7 devDependencies.@types/react-dom=19.2.3
npm install --include=dev ./aideal-ui-*.tgz
npm run verify
npm run samples
```

## 从导入到渲染

业务只依赖包根和公开的样式入口。应用入口一次性导入 aideal-ui/style.css。verify.mjs 分别检查 JavaScript、样式和组件元数据的实际路径，确认都位于本次安装的 node_modules/aideal-ui/dist 下。应用和库共用 React 实例，组件内的 Context 与业务层建立的主题边界才能保持一致。

以发货仓为例，业务标识同时有数值和字符串。仓库编号 0 是一个有效值。受控数组在内存里保留这个类型，原生表单序列化后会得到字符串。打开 src/main.tsx，对照其中的 names 函数和下面的读取方式。

```ts
function readOrder(form: HTMLFormElement) {
  const data = new FormData(form);
  const stores = data.getAll('stores').map(String);
  const [min, max] = data.getAll('budget').map(Number);
  return { stores, min, max, rating: Number(data.get('rating')) };
}
```

同名字段用 getAll，才能完整保留多个仓库和两个范围端点。接入服务端时应在接口边界校验标识集合、端点顺序与允许的步长。客户端的限制只负责交互体验。

## 验证用户能完成任务

先空提交，观察提示与焦点。选择东莞一仓和深圳二仓，移除一项，再搜索补回。用键盘调整运费上下界并选择半星。提交时先核对弹窗内容，按 Escape 回到提交按钮，再次打开并确认。最后检查表格新增行、排序和表单重置。桌面和手机宽度各走一次，浏览器脚本会把关键界面和断言结果写入 artifacts。

src/contracts.tsx 还会随应用一起编译。它既有允许的参数，也有使用 @ts-expect-error 的类型反例。升级后如果参数意外放宽，编译器会指出哪一行预期的限制已经消失。运行时行为与类型约束可以分别定位。

## 给每个组件一份能执行的示例

订单流程只用到一部分组件。组件目录的生成脚本会读取 TypeScript 声明、导出对象和示例代码。scripts/coverage.mjs 遍历 JSX 语法树，检查示例导入和标签的对应关系，包括 Form.Item 等复合写法。再结合组件目录中的 example、article 和 related 字段，代码助手就能找到可编译的调用方式、讲实现的章节和进一步的业务用例。

npm run samples 在业务项目里读取 aideal-ui/components.json，逐项比较示例源码，另做一次生产构建。每个入口在独立的浏览器页面里挂载并卸载，结果写入 samples-result.json。建议把压缩包、应用锁文件和交互结果作为同一批验收材料保存。下次升级时，在同一个应用里替换压缩包并重跑这组操作，变化就能落到具体的用户动作上。
