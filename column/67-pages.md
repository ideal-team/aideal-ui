# 67 · 给官网发布画一条权限边界，验证过的站点怎样送上 GitHub Pages

上一章的消费测试抓住了一个官网演示没有暴露的泛型错误。把命令写进 README 仍有一个漏洞。审核者可能只打开官网看一眼，或者本地测过 A，真正上传的却是后来重新构建的 B。这一章把验证、留档和发布变成三个可以单独检查的动作。

先划清一条业务边界。一次合并不等于同意公开站点。我们需要每个提案都能留下可下载的预览，同时保留选择发布时机的能力。即使仓库当前无法使用 Pages，也应当能跑完检查并交付静态文件。

## 两份工作流，共用一套构建

打开 .github/workflows/ci.yml 和 .github/workflows/pages.yml。前者支持推送到 main、向 main 发起拉取请求和被其他工作流调用。后者只接受手动触发。根据 [GitHub 可复用工作流说明](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows)，我们从同一提交引用本地 ci.yml，把 package_pages 布尔输入设为 true。

| 入口 | 执行的检查 | 可下载的站点 | 是否尝试部署 |
| --- | --- | --- | --- |
| 面向 main 的拉取请求 | 全部 | 成功时保留 | 否 |
| 推送到 main | 全部 | 成功时保留 | 否 |
| 在 main 手动运行 pages.yml | 重新验证当前提交 | 成功时保留 | 验证成功后部署 |
| 在其他分支手动运行同一份 pages.yml | 分支条件不成立 | 无 | 否 |

手动发布会重新跑一遍验证。它不会跨工作流寻找“最近一次成功”的压缩包。这样能避免排队期间另一个提交抢先构建完成，导致拿错文件。对同一次手动运行，下载用 ZIP 与发布归档都直接取自完成浏览器检查的 docs-dist 目录，中间不再构建。

## 在本地复现验证顺序

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm consumer
pnpm docs:build
test -s docs-dist/index.html
pnpm exec playwright-core install chromium
pnpm e2e
```

CI 使用 Ubuntu、Node 22.21.1 和 package.json 声明的 pnpm 10.23.0。检出完整提交历史，便于需要提交信息的文档工具运行。缓存复用包管理器的下载内容，锁文件仍需检查。自动化环境按 [Playwright 的浏览器安装方式](https://playwright.dev/docs/browsers) 带上 --with-deps，补齐 Linux 上的系统依赖。

这些命令的顺序影响故障定位。类型或单测失败先查源码。pnpm consumer 失败先检查声明与压缩包，尤其注意某个依赖是否只装在开发环境。docs:build 成功但 index.html 为空，检查输出目录。浏览器能加载却无法提交，回看订单工作台的标签页状态和字段校验。工作流只有走完这些步骤才上传普通制品，名字包含提交 SHA，设置保留 14 天。下载前核对运行和提交，解压后从站点根目录打开，不要把 ZIP 文件地址当成官网地址。

## 最后一步为什么另开一个任务

普通构建任务的仓库令牌只声明 contents: read，检出后不保留 Git 凭据。即使申请变更的人改了构建脚本，这个任务也不需要 Pages 的写入权限。发布阶段依赖 build 成功，单独声明 pages: write 和 id-token: write。部署任务不检出源码，不安装依赖，只消费打好的 github-pages 制品。外部 Actions 在两份文件中按具体提交固定，更新时要核对 action.yml 的参数和运行环境。

参考 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。准备正式托管前，先确认仓库套餐支持、站点可见性满足要求，Pages 的来源为 GitHub Actions。建议在 github-pages 环境限制可部署分支，并按团队需要加上审核。工作流里的分支条件可以防止手误；有权限修改工作流的人也能修改条件，真正的独立审批要放在仓库设置中。

如果当前私有仓库的套餐不支持 Pages，可照常从验证运行下载站点检查。这里没有自动变更可见性、购买套餐或直接发布到 npm 的步骤。允许发布时从 Actions 选择 Publish verified site to GitHub Pages，在 main 上手动运行。部署成功后，使用环境输出的 page_url 实际打开页面，核对资源、深链接和订单操作。仅有绿色构建状态，尚不能证明公开地址已经生效。

## 做两次故障演练

第一轮在临时分支把 CSS 核心样式移走。检查消费测试能否拦住回归，确认没有上传站点。第二轮保留所有测试，在普通拉取请求里查看任务列表，应该只有验证任务，不会有发布任务。若要回退已部署的错误版本，可以在 main 上提交经过审查的回退，再手动执行相同发布流程。这样回退和正向发布经过同一条检查路径。

今天的 CI 只能证明当前提交能通过测试。如果读者按专栏顺序检出某个历史提交，怎样知道那一章当时交付的代码也能跑？下一篇把检查扩展到整条提交历史。
