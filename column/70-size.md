# 70 · 新增 FormList 后，只用 Button 的页面多下载了多少代码？

上篇把送货地址编辑器加进组件库，既导出了 FormList，又给 Form 挂上 List。打开一个只有“确认收货”按钮的页面，买家会为这次更新多下载多少 JavaScript？

先说实测结果。用同一套工具分别构建第 68 篇和加入 FormList 后的代码，再分别打包三个最小应用。只用 Button 的应用，前后两次 gzip 都是 2,323 字节。用全部导出的应用增加了 1,504 字节。这个结论有一个重要前提，业务构建工具能识别 ESM 的静态依赖，正确删除没有使用的代码。今天给这个前提加一个可以跑的测试。

## 复现三个入口

在本章对应的提交中运行以下命令。第 68 篇的历史清单可以帮你定位这个版本。源码修改后记得重新构建，测试读的是 dist。

```sh
pnpm install --frozen-lockfile
pnpm build
node scripts/size.mjs
SIZE_DEBUG=1 node scripts/size.mjs
```

最后一行适用于 macOS 和 Linux，额外列出每个结果保留的模块。下表来自 Node 22.21.1 和锁文件里的 Vite 7.3.2。除最后一列外，体积都以字节计。JS 一列已经过 esbuild 压缩。

| 使用的导出 | 加入前 gzip | 加入后 JS | 加入后 gzip | gzip 上限 |
| --- | ---: | ---: | ---: | ---: |
| Button | 2,323 | 5,018 | 2,323 | 4 KiB |
| QRCode | 7,592 | 19,716 | 7,592 | 11 KiB |
| 全部 | 77,102 | 343,738 | 78,606 | 108 KiB |

第 66 篇用独立消费项目检查压缩包能否安装和渲染。这一篇在包内通过公开名称解析 exports，保留这两项检查可以分别定位发布缺件和打包回归。若想复核第一列，可在第 68 篇的独立检出中构建，复制本章脚本到该副本的 scripts 下，去掉针对全量入口必须包含 FormList.js 的一行断言。旧版本还没有这个文件。

## 为什么测试里要给全局变量赋值

scripts/size.mjs 通过 [Vite 的 build 函数](https://vite.dev/guide/api-javascript.html#build) 分三次构建。用插件在内存里提供一个入口，每次只使用下面的一组代码。

```js
import { Button } from 'aideal-ui';
globalThis.__aidealSize = Button;
```

```js
import { QRCode } from 'aideal-ui';
globalThis.__aidealSize = QRCode;
```

```js
import * as UI from 'aideal-ui';
globalThis.__aidealSize = UI;
```

只写 import 又从来不用，打包器可能把整个按钮都删掉。把值交给外部可见的变量后，打包器需要保留相应的实现。第三组把整个命名空间交了出去，外部能在运行时读取任意属性。如果改成只读取 UI.Button，打包器仍有机会消掉其余导出。脚本只生成代码，不执行这些赋值，write 关闭也避免把测试结果写进发布目录。

每次只生成一个 ES2020 目标的 JS 文件，React、React DOM 及它们的子路径交给宿主。二维码依赖 qrcode.react 保留在统计范围内。三个入口各自独立构建，避免一次多入口构建把公共部分抽到另一个文件里，造成只看入口文件就低估用量。

## 用一组正反对照证明二维码确实被移除了

打开调试输出，Button 这一组只有入口自身、button.js、theme.js 和 cx.js。再查 QRCode，应该能找到 extras/QRCode.js 和 qrcode.react 的实际实现。全量入口中还要看到 FormList.js、表格和 AI 组件。这样即使二维码依赖改了路径，测试也不会因为所有入口都匹配不到旧路径而误判成功。

判断依据是 [Rollup 的输出模块信息](https://rollupjs.org/javascript-api/)。对 chunk.modules 逐一检查，只保留 renderedLength 大于零的模块。打包器为了分析再导出关系而读过一个文件，和这个文件最终贡献了代码，是两件不同的事。这里检查的是后者。模块长度用于判断是否保留，不能把它们逐项相加当成网络传输量。

最终字节数直接来自 chunk.code。用 Buffer.byteLength 计算 UTF-8 字节，再用 [Node 的 gzipSync](https://nodejs.org/api/zlib.html#zlibgzipsyncbuffer-options) 按等级 9 对整个文件压缩。多个模块能共享重复内容，因而全量增加的 1,504 字节也不能拿来当作独立引入 FormList 的成本。

## 让测试真的失败两次

我在测试副本里把第一组改成同时导入 Button 和 QRCode，并将两者放进数组赋给全局变量。执行后先看到 Button 意外包含 extras/QRCode.js。恢复入口，把按钮上限从 4 KiB 降至 1 KiB，再次执行，错误明确指出 2,323 字节超过 1,024 字节。两次命令都以非零状态结束。

这两类错误需要分别处理。看到陌生模块，先沿静态导入检查公共工具、组件静态成员和包的 sideEffects 声明。不要为了让数字变小就关闭所有副作用，本库的 CSS 仍然要被保留。若模块都在预期之内，再比较构建目标、依赖升级和功能增量。预算刻意留了余量，调整时应附上同环境的前后对照。

这里没有计入单独引入的 aideal-ui/style.css、React 宿主、业务代码和 HTTP 头。若要评估真实首屏，还要在浏览器检查实际分块、缓存和服务端压缩方式。尤其不要从这一组结果推断只用按钮时样式也会按需裁剪。

## 让另一台机器跑出可比较的结果

把 pnpm size 放到 pnpm check 的最后。在这之前，流水线已经基于同一份锁文件完成构建，避免误量上次留下的 dist。比较时关注意外出现的模块与预算上限。不同系统和压缩库可能产生少量字节差异，因此不要断言每次都精确等于表格中的数字。

[第 68 章的首次远端验证](https://github.com/ideal-team/aideal-ui/actions/runs/50838513751)还有一个很实际的教训。单测、消费工程和官网构建都已完成，安装浏览器时却报告 Playwright 1.56.1 不支持 ubuntu26.04-x64。ubuntu-latest 指向的系统会变化，pnpm 锁文件无法约束它。检查已安装的 playwright-core/lib/server/registry/index.js，可以找到 ubuntu24.04-x64 对应的 Chromium 下载项。这一章把执行检查的运行器固定在 ubuntu-24.04，保留 Playwright 安装和浏览器测试。下次升级时要一起复核运行器和工具版本。

现在文章里的数字可以回到具体版本重新计算了。下一篇准备 CSDN 稿件时，我们把对应章节的源码、测试和提交链接一起交给读者。
