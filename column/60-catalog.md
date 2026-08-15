# 60 · 让 AI 查到真实的组件参数，用 TypeScript 生成组件目录

上一章的二维码有一个很容易写错的状态。扫码完成叫 scanned，失效叫 expired。助手如果按照记忆写成 disabled，代码看起来合理，业务却不会显示失效提示。可以在每次对话里贴一份接口说明，但接口更新后谁负责同步？本篇将 src/index.ts 作为唯一的公开导出入口，让组件文档和助手在构建时得到相同的参数信息。

## 先观察读者最终拿到什么

```sh
pnpm build
node -e "const x=require('./dist/components.json').exports.find(x=>x.name==='QRCode');console.log(x.props[0].filter(p=>p.name==='status'))"
```

这里可以看到可选性和状态字面量。接着把 QRCode 换成 Button。它的 props 为什么会有两组？回到第 3 篇，普通按钮与链接分属两个重载。将所有字段合并成一张表，会错误地暗示 href 和 htmlType 可以同时出现。我们按调用签名保存各自的必填项。ErrorBoundary 是类组件，读取构造签名。Typography 提供静态成员，不能把整个命名空间当成一个可直接渲染的元素。

## 辨别“文件里有”和“包里有”

scripts/catalog.mjs 读取 tsconfig.json 建立 Program，定位入口的模块符号，调用 getExportsOfModule。遇到别名先 getAliasedSymbol 再检查 Value 标记。这样能穿过 export * 和重命名导出，过滤仅用于编译的接口。接着检查参数类型中的属性、注释和可选标志。核心步骤可对照 [TypeScript Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)。

我们把源文件路径转换为仓库相对路径。构建末尾断言不包含当前工作目录，避免把开发机目录写进公网产物。组件的中文用途保存在 scripts/terms.json。类型系统知道 Table 能接收哪些属性，却无法推断用户输入“跨页多选”时应该先看哪份示例。机器能抽取的事实与人维护的搜索词分开更新。

## 给信息量设上限

完整的 HTML 属性加事件有几百项。当前目录保留项目声明与一组常用原生属性，额外 aria-*、data-* 和原生事件仍以声明文件为准。条件类型、泛型关联与 overload 内的互斥也不能只用字符串判断。因此校验工具应把未列出项标为待检查，不能断言所有未知键都非法。下篇会把示例交回 TypeScript 做正式检查。

除了 JSON，dist/llms.txt 提供紧凑的名称索引，llms-full.txt 则合并同一版本全部章节。建议先检索索引，找到目标再取对应示例。构建和打包均会重新生成目录，避免客户端读取上个版本留下的文件。

## 试一次故障注入

将按钮的链接重载临时删除，单独运行 node scripts/catalog.mjs，检查两条重载断言能否报告故障。恢复源码再执行 pnpm check。仓库另外比较两种入口的运行时导出，防止包声明与实际可调用对象脱节。下一篇把“这段文档里的 TSX 到底能不能编译”也变成构建问题。
