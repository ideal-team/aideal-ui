# AiDeal UI

[![验证状态](https://github.com/ideal-team/aideal-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ideal-team/aideal-ui/actions/workflows/ci.yml)

AiDeal UI 是一套面向 React 19 的 TypeScript 组件库。你可以从订单页面的第一个按钮开始，用 126 课搭建自己的组件库，也可以直接查阅 106 个组件的属性、示例和实现思路。代码采用 [MIT 许可](LICENSE)。

[打开官网](https://ideal-team.github.io/aideal-ui/) · [开始第 001 课](https://ideal-team.github.io/aideal-ui/#/read/001) · [组件文档](https://ideal-team.github.io/aideal-ui/#/api/Button) · [体验订单工作台](https://ideal-team.github.io/aideal-ui/orders.html)

## 在本地运行官网

使用 Node 22.21.1 和 pnpm 10.23.0。在仓库根目录执行以下命令，打开终端显示的本机地址。

```sh
pnpm install --frozen-lockfile
pnpm docs:build
pnpm exec vite preview --outDir docs-dist
```

首页和组件文档入口在 [site/main.tsx](site/main.tsx)，阅读页面在 [site/Course.tsx](site/Course.tsx)。[构建脚本](scripts/handbook.cjs)根据[课程目录](site/handbook/lessons.json)、[讲义](site/handbook/lessons/)和[组件索引](site/handbook/components-map.json)生成独立的课程文件。请使用 HTTP 服务预览，直接双击 HTML 文件可能无法加载课程。

## AI 接入

在官网打开 [AI 接入](site/AiGuide.tsx)（路由 `#/ai`），用一句需求查找组件，预览并复制当前版本的参数、示例和验收要求。组件详情页也有“复制给 AI”。本地检索无需模型或密钥。

要让模型比较组件并生成 TSX，请在安装依赖后参考 [.env.example](.env.example) 配置仅存于本机的 `.env.local`。已有硅基流动配置文件时，可只填写 `AIDEAL_MODEL_ENV=/absolute/path/to/.env`。运行 `pnpm docs:build` 和 `pnpm ai:serve`，打开终端给出的本机地址。静态文件和 GitHub Pages 仅提供离线功能。

点击“让模型选组件”时，服务发送需求和精简目录。点击“生成代码”时，服务发送需求与所选组件资料。请先脱敏，调用会使用模型额度。生成结果在本机做 TypeScript 检查，不会自动执行。详见[模型接口实现](scripts/ai-server.mjs)。

从源码仓库执行 `pnpm build` 后，可用 `node scripts/cli.mjs search 部门` 查找组件，或用 `node scripts/cli.mjs info Select value` 核对重载。命令行和 MCP 脚本随仓库提供。详见[命令行实现](scripts/cli.mjs)。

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

## 发布官网

[GitHub Pages 工作流](.github/workflows/pages.yml)从 `main` 手动运行，使用同一次验证生成的 `docs-dist/`。GitHub Actions 使用项目站点地址 `https://ideal-team.github.io/aideal-ui/`。其他部署可在运行 `pnpm docs:build` 前通过 `AIDEAL_SITE_URL` 指定站点根地址，默认使用 `https://ui.wliang.bond/`。

## 开发专栏

| 章节 | 课程范围 |
| --- | --- |
| [01　架构与技术选型](https://ideal-team.github.io/aideal-ui/#/read/001) | 001 – 005 |
| [02　工程化与开发体验](https://ideal-team.github.io/aideal-ui/#/read/006) | 006 – 013 |
| [03　Design Token 与主题系统](https://ideal-team.github.io/aideal-ui/#/read/014) | 014 – 021 |
| [04　底层能力与 Hooks 抽象](https://ideal-team.github.io/aideal-ui/#/read/022) | 022 – 033 |
| [05　基础组件与共同规范](https://ideal-team.github.io/aideal-ui/#/read/034) | 034 – 053 |
| [06　复杂组件与核心算法](https://ideal-team.github.io/aideal-ui/#/read/054) | 054 – 078 |
| [07　性能与质量保障](https://ideal-team.github.io/aideal-ui/#/read/079) | 079 – 086 |
| [08　发布、兼容与维护](https://ideal-team.github.io/aideal-ui/#/read/087) | 087 – 092 |
| [09　让 AI 理解组件库](https://ideal-team.github.io/aideal-ui/#/read/093) | 093 – 100 |
| [10　MCP、Skills 与编程助手评测](https://ideal-team.github.io/aideal-ui/#/read/101) | 101 – 108 |
| [11　构建 AI 应用组件](https://ideal-team.github.io/aideal-ui/#/read/109) | 109 – 120 |
| [12　企业项目交付与架构演进](https://ideal-team.github.io/aideal-ui/#/read/121) | 121 – 126 |

请从[课程目录](https://ideal-team.github.io/aideal-ui/#/read)按顺序阅读。每课的练习代码可在对应的 `lesson-NNN` 标签中查阅，例如 [lesson-001](https://github.com/ideal-team/aideal-ui/tree/lesson-001)。[源码开发记录](column/)与 `scripts/history.mjs` 配套，供维护者复现实现与测试。
