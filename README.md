# AiDeal UI

用于 React 19 的 TypeScript 组件库与中文工程实战专栏。项目仍处于 alpha 阶段。MIT 授权，组件源码、测试和配套文章随同一次提交交付。

使用 Node 22.21、pnpm 10.23。在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm pack
```

在 React 项目中通过本地 tgz 安装，应用入口引入 `aideal-ui/style.css`。仓库名称不代表 npm 上已有同名正式版本。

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
