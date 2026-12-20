# 88 · 让编程助手先选对组件，再写出能编译的代码

给同一张成员表单加两个输入框。第一个填写所属部门，只能提交已有部门的编号。第二个填写邮箱，可以从通讯录挑一个，也可以输入新地址。把两句需求交给编程助手，它可能为两个字段都写一个带搜索的下拉框。页面看起来没问题，直到有人试着提交通讯录里没有的邮箱。

上一篇验证虚拟列表时，我们用记录编号和屏幕坐标判断有没有滚到目标行。给编程助手做检索，也可以先定一个能复现的标准。输入“查看 `Input.TextArea` 的参数”，第一条结果应该能查到多行输入框的 `autoSize`。如果点进去只看到单行输入框的属性，后面复制再多资料也帮不上忙。

这一篇把第 60 至 63 篇的组件目录、示例和只读查询接到官网。先试只有业务描述的需求，再看用户已经给出 JSX 标签时，怎样直接找到对应的属性声明。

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

以“现有部门”为例，可以取出“现有”“有部”“部门”三个相邻字对。“部门”是 Select 的业务别名，能让它进入候选集。只有前面的名称、别名和单词匹配都没命中，才累计字对分数。每个不同的字对命中别名得 3 分，仅命中说明得 1 分，合计至少 2 分才保留。因此只在说明里碰巧找到一个“现有”，还不足以推荐这个组件。检索只给已有导出排序，不能凭空造一个 DepartmentPicker。

官网把范围收在可展示的组件，命令行和 MCP 还可以查工具函数。三者使用同一份构建目录和排序函数。输入框里的本地匹配在浏览器内完成。

## 输入 Input.TextArea，为什么要打开 TextArea？

给成员表单再加一个“交接备注”，内容超过两行时让输入框自动增高。同事发来一段 `<Input.TextArea />`，你想知道最多能长到几行。先按 README 安装依赖，在仓库根目录运行下面的命令。

```sh
pnpm build
node scripts/cli.mjs search "查看 Input.TextArea 的参数"
node scripts/cli.mjs info TextArea autoSize
```

第一条查询依次返回 `TextArea` 和 `Input`。把首项的 `name` 原样传给 `info`，就能读到 `autoSize` 接受布尔值或带有 `minRows`、`maxRows` 的对象。于是我们可以写 `autoSize={{ minRows: 2, maxRows: 5 }}`，把备注框的高度控制在两行到五行之间。

为什么要保留点号？把 `Form.Item` 去掉点号恰好能得到 `FormItem`，同样处理 `Input.TextArea` 却会得到目录中不存在的 `InputTextArea`。如果把它拆成两个单词，父组件和子组件又都会命中。这个问题可以回到组件的导出方式来回答。

```sh
node --input-type=module -e "import { Input, TextArea } from 'aideal-ui'; console.log(Input.TextArea === TextArea)"
```

这里会打印 `true`。在 `src/controls/Input.tsx` 里，`Object.assign` 把同一个 `TextArea` 挂到了 `Input` 上。`scripts/component-members.mjs` 记录了 10 组有独立导出的成员，检索时可以用成员名找到组件目录里的正式名称。

沿着 `scripts/component-search.mjs` 走一遍“查看 Input.TextArea 的参数”。检索器先用 NFKC 统一全角和半角写法，再转为小写，从整句话中提取点号两侧的标识符。查表时忽略点号旁的空格，因此 `input . TEXTAREA` 也能查到同一个成员。

| 查询 | 首项 | 排序依据 |
| --- | --- | --- |
| `TextArea` | `TextArea` | 完整导出名精确命中，得 1000 分 |
| 查看 `Input.TextArea` 的参数 | `TextArea` | 成员映射命中，得 975 分。单词 `Input` 只得 400 分 |
| 用 `DatePicker.RangePicker` 选日期 | `RangePicker` | 成员映射命中，保留日期范围的参数说明 |
| `Input.TextAreaFoo` | `Input` | 成员名到 `Foo` 才结束，不能截出 `TextArea` |

为什么把成员匹配放在 975 分？它排在完整导出名之后，又高于去掉点号、空格、下划线和短横线后匹配的 950 分。具体差几分不重要，重要的是这三条规则的先后顺序。同一个候选命中成员映射后，不再叠加单词分。

可以再试一次 `Layout.Header`。它没有单独的 `Header` 导出，沿着 `Layout` 的说明查看这个成员就够了。

## 复制时为什么要把重载分开

回到部门字段。即使找对了 `Select`，还需要确认哪些属性可以一起用。

```sh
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

1. 调用 `search_components`，传入 `{"query":"部门"}`，确认首项的 `name` 是 `Select`。
2. 给 `get_component_api` 和 `get_component_examples` 分别传入 `{"name":"Select"}`，找出单选与多选的边界。
3. 给 `validate_component_usage` 传入 `{"name":"Select","props":["aria-label","options","mode","value"]}`。它只收到属性名，无法判断上面例子里的 0 是否应该写成数组。把代码放进消费工程继续编译。

换成多行备注时，同样把检索结果的 `name` 传给后续工具。搜索词可以是 `Input.TextArea`，查询 API 时传 `{"name":"TextArea"}`。

这套服务还能按登记的文件名读取组件源码。连接前应确认客户端可以接收该项目的源码。无需向官网提供 API 密钥。

## 怎么证明这条链路可用

```sh
pnpm check
pnpm docs:build
node scripts/check-ai-site.mjs
pnpm a11y
```

`scripts/check-search.mjs` 先从构建好的包里取出每个成员，逐一比较它和独立导出是否指向同一个对象。接着用成员名、JSX 标签和带中文的问句查询，断言第一条结果。只检查“候选列表里出现过 TextArea”会漏掉一个关键情况。官网默认展示首项的提示词，排在第二位时，用户直接点复制就会拿到另一份参数表。

命令行测试检查属性重载，MCP 测试用“DatePicker.RangePicker 怎么用”核对首项。浏览器测试从真实构建页进入，检查组件链接、复制内容与下载文件，并在窄屏和暗色主题下验收。最后回到开头的部门示例，选中编号 0，确认清空后显示“未选择”。

这些检查能证明传给助手的资料与本次构建一致。要判断资料能否提高某个模型的首次编译成功率，仍要按[第 63 篇](https://github.com/ideal-team/aideal-ui/blob/main/column/63-skill.md)的对照方法实际运行模型，单独统计超时、编译错误和交互失败。

还有一种情况值得单独试。用户只描述临时访客如何填写收件地址，没提组件名，也没用到我们登记的业务别名。本地检索如果连候选都找不到，下一篇就从这条需求出发，看看该给模型哪些资料，以及拿到代码后怎样验证它。
