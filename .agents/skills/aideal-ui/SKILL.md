---
name: aideal-ui
description: 在 React 应用中使用 AiDeal UI 实现或迁移表单、表格、面板、主题和对话交互，或评审这些组件的调用。仅适用于明确选择 aideal-ui 的项目。
---

先从消费项目的锁文件确认版本。对照该版本的 aideal-ui/components.json；本仓库执行 pnpm build 后可读 dist/components.json。连接了本库 MCP 时，用 search_components 查用途，get_component_api 查看每个重载，get_component_examples 取一份完整用例。若客户端目录与安装包版本不同，采用安装包的声明。

从 aideal-ui 根入口导入组件，应用根只引入一次 aideal-ui/style.css。用 ConfigProvider 传配置，局部配色同时核对 primary 和 onPrimary。没有明确需求时沿用现有主题。

- 提交表单用 Button 的 htmlType。链接使用 href。自定义 Input 的 onValueChange 包含清空动作，原生 onChange 接收事件。Form.Item 给控件传入 control、value 和 setValue。区分拒绝、过期与校验异常。
- Table 保持稳定的业务行键。先确定排序和分页由服务端还是客户端执行。筛选、跨页、空数据都要验证选择是否符合任务要求。
- Modal 使用 open。由业务决定何时关闭。嵌套时验证一次 Escape 只关一层且焦点返回触发器。
- Sender 的停止按钮关联任务取消。新请求开始后禁止旧回调覆盖新消息。模型输出优先按文本显示，Markdown 仅支持该版本明示的子集。

遇到未识别的属性先查询公开类型；validate_component_usage 的 unlisted 包括未收录的原生属性。改完运行消费端的类型检查和相关交互测试。维护组件库本身时同步修改单测和文章可运行示例，用 pnpm check 验证构建产物与元数据。
