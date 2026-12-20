# AiDeal UI

[![验证状态](https://github.com/ideal-team/aideal-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ideal-team/aideal-ui/actions/workflows/ci.yml)

面向 React 19 的 TypeScript 组件库，附中文工程实战专栏。每章有独立提交，可按当时的源码、锁文件和测试复现实验。代码沿用 [MIT 许可](LICENSE)，当前版本为 0.1.0-alpha.2。

## 先看官网

官网源码在 [site/](site/)。修改首页、组件文档和专栏导航请看 [main.tsx](site/main.tsx)，订单演示和模拟问答在 [Showcase.tsx](site/Showcase.tsx)。运行 `pnpm docs:build` 时，[构建脚本](scripts/site.mjs)会读取 [专栏文章](column/) 和组件目录，生成 `docs-dist/index.html`。

在 [Actions](https://github.com/ideal-team/aideal-ui/actions/workflows/ci.yml) 的成功运行页下载 aideal-site 产物，解压后打开 index.html。也可以完成下面的本机构建，直接打开 docs-dist/index.html。首页有可操作的订单示例和本地模拟问答，可在组件页面试用交互、查属性、复制代码，或进入专栏阅读对应章节。部署配置见[第 67 篇](column/67-pages.md)。

## AI 接入

在官网打开 [AI 接入](site/AiGuide.tsx)（路由 `#/ai`），用一句需求查找组件，预览并复制当前版本的参数、示例和验收要求。组件详情页也有“复制给 AI”。本地检索无需模型或密钥。

要让模型比较组件并生成 TSX，请在安装依赖后参考 [.env.example](.env.example) 配置仅存于本机的 `.env.local`。已有硅基流动配置文件时，可只填写 `AIDEAL_MODEL_ENV=/absolute/path/to/.env`。运行 `pnpm docs:build` 和 `pnpm ai:serve`，打开终端给出的本机地址。静态文件和 GitHub Pages 仅提供离线功能。

点击“让模型选组件”时，服务发送需求和精简目录。点击“生成代码”时，服务发送需求与所选组件资料。请先脱敏，调用会使用模型额度。生成结果在本机做 TypeScript 检查，不会自动执行。详见[第 89 篇](column/89-model-api.md)。

从源码仓库执行 `pnpm build` 后，可用 `node scripts/cli.mjs search 部门` 查找组件，或用 `node scripts/cli.mjs info Select value` 核对重载。命令行和 MCP 脚本随仓库提供。详见[第 88 篇](column/88-ai-integration.md)。

## 本地验证

使用 Node 22.21.1、pnpm 10.23.0 和完整 Git 历史。

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm consumer
pnpm docs:build
pnpm exec playwright-core install chromium
pnpm e2e
pnpm a11y
pnpm pack
```

macOS 上已安装 Chrome 时可直接运行端到端测试。Linux CI 固定使用 Ubuntu 24.04 并安装 Chromium 系统依赖。pnpm dev 启动 dumi 示例实验室，pnpm lab:build 生成 lab-dist。对外展示的官网由 Vite 打包，包含文章、演示和 API 检索。

## 在应用中试用

在 React 19.3.1 应用中安装刚生成的本地压缩包。以下命令假设压缩包已放到应用根目录。应用需自行安装相同版本的 react 和 react-dom。

```sh
pnpm add ./aideal-ui-0.1.0-alpha.2.tgz
```

```tsx
import { Button } from 'aideal-ui';
import 'aideal-ui/style.css';

export function SaveOrder({ onSave }: { onSave: () => void }) {
  return <Button type="primary" onClick={onSave}>保存订单</Button>;
}
```

## 查看组件契约与 AI 工具

- pnpm build 使用 father 构建 ESM、CommonJS 和声明文件，并从公开类型生成 dist/components.json、llms.txt 和 llms-full.txt。样式单独引入一次。
- 将 MCP 客户端的工作目录设为本仓库，使用 node scripts/mcp.mjs 启动只读服务。可先试 search_components、get_component_api 和 get_component_examples，随后用 TypeScript 验证生成结果。参阅[项目技能](.agents/skills/aideal-ui/SKILL.md)与[工具测试](scripts/check-mcp.mjs)。
- pnpm check 包括类型、单测、构建、消费入口、示例编译、只读 MCP、检索与类型样例、打包体积、草稿离线测试与主题对比度检查。pnpm consumer 另在临时工程安装真实压缩包，检查服务端渲染及 CSS。
- pnpm a11y 扫描桌面和移动宽度的明暗两套主题，并记录 .generated/axe.json。对比度复核保留原始记录，补充实际背景取样和叠层检查。无法判定的样式会令检查失败。

## 使用边界

组件库要求应用提供匹配的 React 和 React DOM，版本范围为 ^19.2.3。当前完整回归使用 19.3.1，React 18 应用可查阅[原版](https://github.com/ideal-team/aideal-ui/tree/backup/main-before-react19-066de27)。Select 和 TreeSelect 支持单选与多选，Slider 支持单值或双滑块，Rate 可按半星选择，虚拟表格使用固定行高。Upload 需显式指定 action 或 customRequest，默认不发送文件，Markdown 仅处理文本和代码围栏。示例问答没有接入真实模型，静态检索与类型用例也不能代替实际模型评估。对照 Ant Design 的设计和用例时，请以本库声明、示例与测试为准。

## 复现与编辑

- 从[第一篇](column/01-package.md)开始。运行 node scripts/history.mjs 检查章节与提交，并用 node scripts/history.mjs --replay 03 在临时目录验证指定章节。
- pnpm csdn 将每章最近一次已提交的修订版导出到 .generated/csdn，并在清单中保留首发提交号。发送草稿前应在本机配置扩展，审查内容并核对仓库读者权限，详见[第 71 篇](column/71-csdn.md)。
- 贡献新功能时，请增加能复现问题的测试、可编译示例和检索词。采用本系列的一篇一提交约定时，请先阅读上一篇，按序新增专栏文章，与实现一起提交。

## 专栏目录

1. [从一个会在 Node 里报错的包开始，搭建 AiDeal UI](column/01-package.md)
2. [同一页面两套主题，ConfigProvider 怎样继承颜色与交互配置](column/02-theme.md)
3. [Button 的两个时钟，怎样延迟动画又防止重复提交](column/03-button.md)
4. [从两个按钮扩展到响应式结算页，间距到底归谁管](column/04-layout.md)
5. [谁说了算？给交互组件设计一份可验证的状态契约](column/05-controllable-state.md)
6. [Checkbox 的第三种外观、两份提交结果和一次表单重置](column/06-checkbox.md)
7. [两组 Radio 为什么互相取消？从浏览器分组规则设计单选 API](column/07-radio.md)
8. [Switch 从点击到确认，如何处理键盘、等待与失败](column/08-switch.md)
9. [做一个懂中文输入法的 Input，再给 TextArea 加上自适应高度](column/09-input.md)
10. [每输入一个字都重画整张表？用字段订阅与快照实现 Form Store](column/10-form-store.md)
11. [表单何时算提交成功？让 Form.Item、错误提示和异步保存真正协作](column/11-form.md)
12. [InputNumber 里为什么要同时存一个字符串和一个数字](column/12-input-number.md)
13. [InputOTP 该有几个输入框？从前导零、整段粘贴和移动端填写说起](column/13-otp.md)
14. [Slider 的拖动预览和完成回调，怎样避免松手后多查一次](column/14-slider.md)
15. [五星评价里的三种状态，为什么鼠标移过第三颗星不该改写订单](column/15-rate.md)
16. [NativeSelect 如何同时处理数字 1 和字符串 "1"](column/16-native-select.md)
17. [AutoComplete 如何在不夺走输入焦点的情况下选中候选项](column/17-auto-complete.md)
18. [搜索后只移动看得见的门店，Transfer 的三个集合如何协作](column/18-transfer.md)
19. [Upload 上传队列怎么限流，移除以后又怎么挡住迟到的成功回调](column/19-upload.md)
20. [Pagination 实战，删掉最后一条订单以后应该显示哪一页？](column/20-pagination.md)
21. [Table 实战，为什么第一页永远看不到最大的一笔订单？](column/21-table.md)
22. [表格勾选不能只保存行号，跨页全选、半选和禁用行的实现](column/22-table-selection.md)
23. [VirtualList 从一万条订单日志推导渲染窗口](column/23-virtual-list.md)
24. [虚拟列表里的长文本，怎样测量高度并保住阅读位置？](column/24-measured-list.md)
25. [Tree 组件的两条遍历路径，键盘只走可见节点，勾选还要进入折叠分支](column/25-tree.md)
26. [Card 和 Descriptions，给订单详情设计一套不会丢掉零值的布局](column/26-detail.md)
27. [用 List 和 Timeline 描述订单历史，倒序时怎样保住阅读顺序](column/27-history.md)
28. [Avatar 换人后仍然显示旧占位符？用图片身份管理失败状态与 Badge 计数](column/28-identity.md)
29. [从 99+ 到 100%，Statistic 和 Progress 如何避免误报](column/29-metrics.md)
30. [等待、空结果和失败，Empty 与 Skeleton 应该在哪一刻交接](column/30-placeholder.md)
31. [选项卡还是分段选择？Tabs 与 Segmented 的两种焦点模型](column/31-nav-tabs.md)
32. [页面位置与流程进度，给 Breadcrumb 和 Steps 找准“当前”](column/32-nav-steps.md)
33. [展开侧栏会改变当前页吗？把 Menu 和 Collapse 的状态分开](column/33-nav-menu.md)
34. [目录总是选错最后一节？用 Anchor 和 Affix 统一滚动坐标](column/34-nav-anchor.md)
35. [回到顶部之后，下一次按 Tab 会去哪里？实现 FloatButton 与 BackTop](column/35-nav-float.md)
36. [一套关闭协议实现 Modal 和 Drawer，按下 Escape 之后谁做决定](column/36-dialog.md)
37. [退款按钮靠近屏幕边缘时，Tooltip 与 Popover 该往哪边开](column/37-popup.md)
38. [同一个请求的两条通知，让旧计时器找不到新错误](column/38-feedback.md)
39. [一串相同的“关闭”，让图标和标签说清自己会移除什么](column/39-text.md)
40. [XScroll 实战，滚动到底触发了三次请求怎么办](column/40-scroll.md)
41. [点在弹层里面却被关掉，沿着两棵树排查 Portal](column/41-portal.md)
42. [先淡出还是先销毁？把动画中断和渲染故障圈在一张卡片内](column/42-boundary.md)
43. [让代码留在气泡里，给模型回复划一条渲染边界](column/43-ai-bubble.md)
44. [回车究竟归谁，Sender 的输入法、发送与附件队列](column/44-ai-sender.md)
45. [一次回车只做一件事，给 Sender 接上 Prompts 和 Suggestion](column/45-ai-suggestion.md)
46. [一次重排就串了会话，Conversations 与 Sources 的身份设计](column/46-ai-conversations.md)
47. [一次请求能切出多少种边界？用字节切分测试 SSE 和 StreamingText](column/47-ai-streaming.md)
48. [停止以后为什么还能收到旧答案？把任务进度和取消写成可测试的协议](column/48-ai-thought-chain.md)
49. [一万条检索记录只挂载几行？给 VirtualTable 保留真实的表格结构](column/49-advanced-table.md)
50. [VirtualTree 只有四行可见，如何让键盘跳到第两千个节点](column/50-advanced-tree.md)
51. [从“东站”到“乙区 / 东站”，Select 和 TreeSelect 应该提交什么](column/51-advanced-select.md)
52. [Cascader 切换上级之后，为什么要丢掉仍然合法的门店编号](column/52-advanced-cascader.md)
53. [DatePicker、TimePicker 和 RangePicker，为什么“6 月 1 日”不应该变成一个时间戳](column/53-dates.md)
54. [键盘翻到下个月，需要发请求吗？给 Calendar 分开焦点、选中与月份](column/54-calendar.md)
55. [ColorPicker 如何让用户输入半个色号，同时保证原生表单只有一个值](column/55-color.md)
56. [Mentions 的替换范围，从 @ 符号到光标，右侧文字怎么办](column/56-mentions.md)
57. [Image 的备用图也坏了怎么办？让 Carousel 给用户留出阅读时间](column/57-media.md)
58. [Splitter 拖动了 40 像素，为什么两栏没有变成 70 比 30](column/58-splitter.md)
59. [水印可以盖在凭证上，二维码为什么要留白？两个 SVG 图层的不同职责](column/59-marks.md)
60. [让 AI 查到真实的组件参数，用 TypeScript 生成组件目录](column/60-catalog.md)
61. [读者复制示例就报错？用声明文件编译整套专栏](column/61-demo-contract.md)
62. [把组件库做成只读 MCP，让助手先查参数再写代码](column/62-mcp.md)
63. [用五个反例检验 AI 编程助手拿到的组件说明](column/63-skill.md)
64. [一份专栏如何长出两个入口，dumi 开发实验室和离线组件官网](column/64-site.md)
65. [一次 Escape 关掉两层弹窗，浏览器怎样补上单测的盲区](column/65-browser.md)
66. [官网能下单，为什么业务项目还编译不过？把压缩包装进一个干净的 React 项目](column/66-consumer.md)
67. [给官网发布画一条权限边界，验证过的站点怎样送上 GitHub Pages](column/67-pages.md)
68. [主分支全绿，能证明读者检出的第 3 章能跑吗？](column/68-history-check.md)
69. [给订单加一组可移动的地址，FormList 如何把焦点留给正确的人](column/69-form-list.md)
70. [新增 FormList 后，只用 Button 的页面多下载了多少代码？](column/70-size.md)
71. [如何把专栏送进 CSDN 草稿箱，断线后也找得回原稿](column/71-csdn.md)
72. [搜索框为何查了两次？修复中文输入和下拉框恢复时的焦点问题](column/72-search-lifecycle.md)
73. [代码能复制，为什么键盘读不到最后一行？给官网接入无障碍回归检查](column/73-accessibility.md)
74. [主题切换后，为什么空表单的报错变淡了？从 1.98∶1 追到颜色继承](column/74-theme-audit.md)
75. [如何在浏览器里复核文字、渐变和水印的对比度？](column/75-review-contrast.md)
76. [给订单选多个配送点，如何让标签、键盘和提交值始终一致？](column/76-multiple-select.md)
77. [两个滑块重合后怎么拖开？从价格区间到半星评分](column/77-slider-range.md)
78. [Upload 进度到 100% 后，为什么还会收到 503？](column/78-upload-transport.md)
79. [上传后跳到第 8,501 条凭证，Listy 的分组为什么会让索引错位？](column/79-listy.md)
80. [图片加载以后卡片挤到了一起，Masonry 怎样重排又保留原来的焦点？](column/80-masonry.md)
81. [附件卡片换列以后，Tour 如何找准目标并把焦点还给用户？](column/81-tour.md)
82. [BorderBeam 光束沿着圆角移动时，为什么按钮仍然能点，焦点环也留得住？](column/82-border-beam.md)
83. [从一键复核到等待回执，Button 的图标与文字如何配合](column/83-button-slots.md)
84. [用 GetProps、GetProp 和 GetRef 写一个有类型提示的复核工具](column/84-type-helpers.md)
85. [用 Table 列筛选复核配送订单，让排序、分页和跨页勾选一起工作](column/85-table-filter.md)
86. [把组件包交给另一个 React 项目，怎样验收一次真实安装？](column/86-install-consumer.md)
87. [浏览器里的虚拟列表，如何验证变高行的定位与可读性？](column/87-virtual-layout.md)
88. [让编程助手先选对组件，再写出能编译的代码](column/88-ai-integration.md)
89. [本地查不到合适的组件时，怎样让模型选型、写 TSX 并检查类型？](column/89-model-api.md)
