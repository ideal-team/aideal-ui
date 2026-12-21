# 62 · 把组件库做成只读 MCP，让助手先查参数再写代码

上一章验证了文档示例。现在把问题交给一个没有读过专栏的助手，要求它生成删除确认框。它可能沿用另一个版本的 visible 属性。让调用端补一句“请保证代码正确”无法给它缺失的接口信息。我们做一个本机运行的 MCP Server，把版本、源码和已验证示例放在查询路径上。

## 第一次查询该返回多少内容

list_components 返回包版本、样式入口和导出摘要。search_components 只做确定性的名称与中文子串检索。用户说“分页”，候选里应有 Pagination；用户说“退出登录”，不一定命中 Modal。这个边界很重要。检索为空时，先换关键词或列目录，避免虚构名称。需要精确签名时再调用 get_component_api。

| 问题 | 用哪个工具 |
| --- | --- |
| 如何组合一个表单 | get_pattern，参数 pattern 传 form |
| Button 需要哪些属性 | get_component_api，保留普通和链接两个重载 |
| 怎么运行一个用例 | get_component_examples |
| 内部怎么处理延迟 | get_component_source |
| 深色主题使用何种配色 | get_design_tokens |
| 参数名是否值得复查 | validate_component_usage |
| 升级前检查什么 | get_migration_guide |

加上列举与检索共九个。get_component_source 由维护者在本地源码目录启动，客户端只能给出导出名称。服务端反查目录，再比较真实路径是否位于 src 内。读源码会把该文件交给连接的客户端，只有在项目允许的客户端上启用。npm 压缩包里没有整个开发仓库，不能直接照搬这项能力。这里的 MCP 不具备发布或修改项目的工具。

## 实际跑一轮协议

```sh
pnpm build
pnpm mcp:test
```

scripts/check-mcp.mjs 用 [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) 的 Client 创建独立 stdio 子进程，完成连接、工具发现、参数调用和关闭。手动接入时客户端命令使用 node，参数是当前仓库 scripts/mcp.mjs 的绝对路径。不要把调试日志写到标准输出，否则会污染传输。客户端若缓存了旧目录，重建后需要重启该子进程。

## 故意传一次旧参数

```json
{"name":"Modal","props":["visible"]}
```

用这组参数调用 validate_component_usage，检查 missing 里有 open，unlisted 里有 visible。再传一个不存在的导出名给 get_component_source，客户端应收到错误结果。真实调用覆盖了参数校验和进程生命周期，直接调用普通 JS 函数看不到这两类问题。

名称检查不能判断 onCancel 是否可调用，也不了解每组原生事件，因此结果特意保留 requiresTypeCheck。下一篇把搜索、取例子和编译串成可复用的开发步骤，检验一个更难的问题，怎样判断“AI 友好”有没有带来可测的改进。
