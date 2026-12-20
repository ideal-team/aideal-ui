# 88 · 让编程助手先选对组件，再写出能编译的代码

给同一张成员表单加两个输入框。第一个填写所属部门，只能提交已有部门的编号。第二个填写邮箱，可以从通讯录挑一个，也可以输入新地址。把两句需求交给编程助手，它可能为两个字段都写一个带搜索的下拉框。页面看起来没问题，直到有人试着提交通讯录里没有的邮箱。

这一篇把第 60 至 63 篇的组件目录、示例和只读查询接到官网。最终要验证两件事。输入需求时能否找到合适的组件？把组件说明复制出去，能否据此判断一段看起来合理的代码在哪儿会出错？

## 从一次错误提交开始

在官网顶栏打开 **AI 接入**，依次试下面三句。每次都查看推荐项，打开组件页验证交互，再回来比较复制内容。

| 需求 | 首选组件 | 要验证的行为 |
| --- | --- | --- |
| 只能从现有部门中选一个 | Select | 搜索文字只用于过滤，选中后保存编号 |
| 允许自由输入新邮箱 | AutoComplete | 没有匹配候选时，仍可保留输入值 |
| 按列排序和筛选 | Table | 排序和筛选后，行键仍指向同一条记录 |

用第一条做个小实验。让“研发部”的编号恰好是数字 0。切换部门、清空选择，再选回研发部。如果把判断写成 `value || '未选择'`，最后一步就会把合法编号当成空值。

```tsx
import { useState } from 'react';
import { Select, type TreeKey } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function DepartmentField() {
  const [value, setValue] = useState<TreeKey | null>(null);
  return (
    <div>
      <Select
        aria-label="所属部门"
        showSearch
        allowClear
        options={[{ value: 0, label: '研发部' }, { value: 1, label: '运营部' }]}
        value={value}
        onChange={setValue}
      />
      <output>部门编号 {value ?? '未选择'}</output>
    </div>
  );
}
```

试着输入一个不存在的部门。既没有新编号，也没有创建部门的请求。换成邮箱字段时，这条限制恰恰要撤掉。决定选型的是允许提交什么值。

## 让三种入口共用检索规则

第 62 篇最初用名称和用途做子串匹配。“只能从现有部门中选一个”不会完整出现在 Select 的说明里。现在打开 `scripts/component-search.mjs`，先看它如何把大小写、全角字符和常见分隔符归一化，再看中文别名如何参与排序。

以“现有部门”为例，可以取出“现有”“有部”“部门”三个相邻字对。“部门”是 Select 的业务别名，能让它进入候选集。单独命中一个常见的描述片段则可能被过滤。先试精确名称，再试别名，最后比较片段，避免一个相似的长描述把明确输入的组件名挤到后面。检索只给已有导出排序，不能凭空造一个 DepartmentPicker。

官网把范围收在可展示的组件，命令行和 MCP 还可以查工具函数。三者使用同一份构建目录和排序函数。浏览器不会把输入发给外部服务。检索规则也不理解所有否定句，遇到歧义时应比较候选组件，或改用确切的名称。

## 复制时为什么要把重载分开

在组件库根目录执行以下命令。首次运行前按 README 安装依赖。

```sh
pnpm build
node scripts/cli.mjs search 部门
node scripts/cli.mjs info Select value
node scripts/cli.mjs example Select
```

查询 Select 的 value 属性时，CLI 会返回两条记录。单选的 value 可以是 TreeKey 或 null，多选的 value 则是只读键数组。把两个重载的字段按名称合并，容易得到这样一段错误用法。

```tsx
<Select aria-label="所属部门" options={[]} mode="multiple" value={0} />
```

单看属性名，四个名字都能找到。把 mode 和 value 放回同一个重载中，就能看出多选要传 `[0]`。如果业务只允许一个部门，则应去掉 mode。这个选择得由需求决定。

点击“复制给 AI”后，先在编辑器里检查粘贴结果。需求和包版本应当在前面，后面保留组件用途、按重载分组的参数、可编译示例和验收要求。目录对原生属性做了节选，最终以安装包声明和消费项目的类型检查为准。输入中如有敏感信息，请先脱敏再交给外部助手。

## 给能调用工具的助手接入 MCP

官网提供 `llms.txt`、`llms-full.txt` 和 `components.json`。只想找名字时，先读短索引。要按程序处理多个重载，直接读取 JSON。还有一种方式是按任务查证，一次只给助手一个组件的资料。

在官网复制 MCP 配置，将示例路径换成这份源码仓库中 `scripts/mcp.mjs` 的绝对路径。运行一次 `pnpm build` 后，在支持 stdio 的客户端启动服务。这里需要完整源码仓库，安装业务组件的压缩包只会带上 dist。按下面的顺序提问。

1. 调用 `search_components`，传入 `{"query":"部门"}`，确认 Select 在候选里。
2. 给 `get_component_api` 和 `get_component_examples` 分别传入 `{"name":"Select"}`，找出单选与多选的边界。
3. 给 `validate_component_usage` 传入 `{"name":"Select","props":["aria-label","options","mode","value"]}`。它只收到属性名，无法判断上面例子里的 0 是否应该写成数组。把代码放进消费工程继续编译。

这套服务还能按登记的文件名读取组件源码。连接前应确认客户端可以接收该项目的源码。无需向官网提供 API 密钥。

## 怎么证明这条链路可用

```sh
pnpm check
pnpm docs:build
node scripts/check-ai-site.mjs
pnpm a11y
```

检索测试覆盖精确名称、中文需求、空输入和无结果。命令行测试分别验证属性重载与不存在的属性。浏览器测试从真实构建页进入，检查粘贴内容与下载文件，并在窄屏和暗色主题下验收。最后回到开头的部门示例，提交编号 0，确认清空后显示“未选择”。

这些检查能证明传给助手的资料与本次构建一致。要判断资料能否提高某个模型的首次编译成功率，仍要按[第 63 篇](https://github.com/ideal-team/aideal-ui/blob/main/column/63-skill.md)的对照方法实际运行模型，单独统计超时、编译错误和交互失败。
