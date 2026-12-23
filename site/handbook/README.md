# AiDeal UI 开发专栏

官网使用一个导航与一个目录，组件示例、类型表与 AI 提示词都读取同一个组件目录。开发专栏从空工程开始，读者逐课实现自己的 `@aideal/ui`。组件文档展示的是实际可运行的 `aideal-ui`，请勿将两者的属性混入同一示例。

## 维护入口

- `lessons.json` 存放顺序、章名、标题、开场与目标。`lessons/NNN.md` 只写正文。标题、目录、翻页和代码复制由网站提供。
- `components-map.json` 每个组件的首项是核心实现课。文档只展示这一个入口。页面通过同一张表反查本课涉及的组件。
- `examples/` 是订单、主题和助手的浏览器演示，使用模拟数据。勿加入服务凭据、工作目录或 Git 归档。
- `scripts/handbook.cjs` 输出站点专用的 AI 资料和按课加载的正文。包内的 `dist` 仍供库和开发工具使用。请发布完整的 `docs-dist` 目录，包括课程和示例。不要只取首页和四份索引。
- `#/read` 是唯一的课程目录。`#/read/001` 是首课。历史地址只重定向。

## 本机检查

使用 Node.js 24、pnpm 10 和本机 Chrome。从仓库根目录执行下面的命令。

```sh
pnpm install --frozen-lockfile
pnpm run docs:build
pnpm test
python3 -m http.server 4180 --bind 127.0.0.1 --directory docs-dist
```

另开终端验证交互。检查只读页面，不触发付费推荐或生成。

```sh
node scripts/verify-docs.cjs http://127.0.0.1:4180/
node scripts/verify-course.cjs http://127.0.0.1:4180/
```
