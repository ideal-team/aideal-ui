# 68 · 主分支全绿，能证明读者检出的第 3 章能跑吗？

上一章把验证过的站点和提交号一起留档。假设有读者反馈，复制第 3 章的 Button 示例后，表单会意外提交。你在最新版本试了一遍，空格只触发一次点击，表单没有提交。此时我们仍然缺一条证据，读者到底运行的是哪一个版本？

专栏给出了一个很实用的定位条件。每章和实现放在同一个提交里。从文章第一次出现的位置，就能确定当时的源码、锁文件、安装命令和测试。今天我们从 Git 本身生成一份清单，再单独复验读者遇到的那个版本。

## 从第一篇开始数

```sh
node scripts/history.mjs > /tmp/aideal-chapters.json
node -e "const r=require('/tmp/aideal-chapters.json'); console.log(r.count,r.chapters[2])"
```

在完整检出的仓库根目录执行。清单使用从 1 开始的 number，数组下标从 0 开始。第三项对应 column/03-button.md，commit 应与 `git log --diff-filter=A --format=%H -- column/03-button.md` 的结果一致。沿 sources 找到 src/button.tsx，再看 tests 里的按钮用例。articleUrl 指向当时的正文，commitUrl 给出相较上一章的变化，sourceUrl 显示那一刻整个工程。链接使用完整提交号，分支后来再移动也不会改变所指的版本。私有仓库仍然要求访问权限。

这一步没有安装依赖，也没有运行任何历史章的测试。structure 为 passed 只说明结构检查通过。replay.requested 为 null，replay.passed 应当是空数组。把这两个结果分开，能避免在发布记录中把“找到了文件”写成“全部版本都能运行”。

如果只想检查第 3 章当时如何阻止意外提交，可以直接读取历史文件，无需切换当前工作区。下面的命令取出当时的组件和测试，打印和按钮类型相关的行。

```sh
node --input-type=module <<'NODE'
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chapters } = JSON.parse(readFileSync('/tmp/aideal-chapters.json','utf8'));
const { commit } = chapters[2];
for (const file of ['src/button.tsx', 'tests/button.test.tsx']) {
  const text = execFileSync('git', ['show', commit + ':' + file], { encoding: 'utf8' });
  console.log(file, text.split('\n').filter(line => line.includes('htmlType')));
}
NODE
```

查到 htmlType 缺省为 button，还要确认调用方有没有显式传 submit。这样能把对话从“我这里没问题”推进到一组双方可以核对的输入和预期。

## 不按日期和提交标题猜章节

起点固定为第一篇 88d43b7，先解析它的父提交，把更早的初始化模板排除。结束位置使用启动时解析出的 HEAD。我们用 [git rev-list](https://git-scm.com/docs/git-rev-list) 按父关系从早到晚遍历，明确要求这一段历史保持线性。若遇到合并提交就停止，避免沿两条路径把同一章数两次。浅克隆需要先补全历史，上一章 ci.yml 里的 checkout 已经设置了 fetch-depth 为 0。这里检查的是按章提交的主线，拉取请求临时生成的合并提交不在验收范围内。

每次比较一对相邻提交。[git diff-tree](https://git-scm.com/docs/git-diff-tree) 输出带状态的文件名，使用 NUL 分隔，路径里的空格不会被拆开。关闭重命名推断，让删掉旧文章再换名的操作无法伪装成正常新增。要求仅新增一篇文章，文件名编号、一级标题编号与遍历序号完全一致。最后用 git ls-tree 对照 HEAD 的文章集合，避免途中删章。

再看新增的实现。只改 README、锁文件或包出口不算完成一个实现。脚本从差异中排除删除行和常见的注释、导入、转导出，要求测试文件之外的实现或 CI 工作流至少有两行带字母或数字的新增内容。这是本专栏用于发现可疑提交的经验规则。它能挡住一个只有空文件的提交，却无法判断文章中“加载期间立即禁用”的承诺是否真的实现。这个判断要交给针对行为的测试与代码审阅。

## 在空目录重跑对应版本

```sh
node scripts/history.mjs --replay 03 > /tmp/aideal-03.json
node scripts/history.mjs --replay 01-02 > /tmp/aideal-first-two.json
node -e "console.log(require('/tmp/aideal-first-two.json').replay)"
```

第一次只重跑引入按钮的版本，第二次包含两个端点。每次先验证完整清单，再为选定的每一章新建临时克隆，关闭本地硬链接，按完整提交号切换到分离头指针。用该章自己的 pnpm-lock.yaml 执行 pnpm install --frozen-lockfile，再执行当时的 pnpm check。版本之间不复用工作目录，前一章遗留的 dist 和 node_modules 就不会掩盖缺失文件。pnpm 的本机包存储仍可复用。运行日志走标准错误，只有全部指定任务成功才把 JSON 写到标准输出。失败时检查退出状态，不要把重定向产生的空文件当成功报告。

先重跑 01 至 02，成功时报告中 replay.passed 为 [1, 2]。再单独运行 03，核对测试结果与构建后的两种包入口。这里还有一个容易混淆的边界。旧章节的 pnpm check 不会自动获得后来才增加的消费项目测试。若要排查 Input 声明中曾出现的泛型泄漏，仍需另外运行前文介绍的消费测试。若要全部重跑，使用 --replay all，提前留足时间和磁盘空间。重跑执行的是旧版本自己的脚本，只应针对可信提交使用。临时克隆隔开了目录，并没有隔离当前用户的系统权限。不要把全量重放放进 pnpm check 本身，否则会产生递归。

## 有意制造一个断号

在独立的验证副本里，从第 1 章之后直接新增编号 03 的文章和一段实现。用当前版本的校验脚本检查该副本，应该在期待 02 的地方报错。再恢复编号，把实现换成两行注释，预期会被实现检查拒绝。这个实验也解释了为什么脚本按当前执行目录选择仓库，早期提交里还没有这份工具，仍然可以用后来的校验器检查它。

有了逐章的固定链接，准备 CSDN 草稿时就能让读者从文章打开对应源码和测试。正式导出之前，我们先接一个新的业务需求，给订单增加一组可移动、可删除的地址。下一篇用 FormList 走完一次真实的增量发布检查。
