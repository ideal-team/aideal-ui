import React, { useState } from 'react';
import { catalog } from '../.generated/data';
import { searchComponents } from '../scripts/component-search.mjs';
import { Code, Copy } from './Copy';
import './ai-guide.css';

type Item = (typeof catalog.exports)[number];
const scenarios = ['只能从现有部门中选一个', '允许自由输入新邮箱', '按列排序和筛选'];
const files = [
  ['llms.txt', '组件索引', '按名字和用途查找导出'],
  ['llms-full.txt', '完整说明', '阅读组件参数和代码示例'],
  ['components.json', '结构化目录', '按程序读取属性和重载'],
];
const mcp = JSON.stringify(
  {
    mcpServers: {
      'aideal-ui': { command: 'node', args: ['/path/to/aideal-ui/scripts/mcp.mjs'] },
    },
  },
  null,
  2,
);
const cli = [
  'pnpm build',
  'node scripts/cli.mjs search 部门',
  'node scripts/cli.mjs info Select value',
  'node scripts/cli.mjs example Select',
].join('\n');

const acceptance: Record<string, string> = {
  Select: '确认只能提交候选值，编号 0 可被选中。区分单选与多选，验证清空后的值。',
  AutoComplete: '确认输入不在候选项中的文本后仍能保留原值，并验证键盘选择和清空。',
  Table: '用稳定的业务行键，验证排序、筛选和翻页之后仍然选中正确的记录。',
  Button: '区分链接和提交按钮。验证键盘激活，以及禁用或加载时不会重复提交。',
  Modal: '验证打开时的焦点、Escape 关闭和关闭后焦点回到触发器。',
};

function promptFor(item: Item, task?: string) {
  const groups = item.props.flatMap((fields, index) =>
    fields.length
      ? [
          item.props.length > 1 ? '重载 ' + (index + 1) : '组件属性',
          ...fields.map(
            (p) =>
              p.name +
              (p.required ? '' : '?') +
              ': ' +
              p.type +
              (p.description ? '  // ' + p.description : ''),
          ),
        ]
      : [],
  );
  return [
    '用 aideal-ui@' + catalog.version + ' 和 React 19 写一个 TypeScript 组件。',
    task ? '需求：' + task : '任务：使用 ' + item.name + ' 实现以下交互。',
    item.name + ' · ' + item.description,
    '应用入口引入一次 import "aideal-ui/style.css"。',
    item.members.length
      ? '关联成员：' + item.members.map((name) => item.name + '.' + name).join('、')
      : '',
    groups.length ? '\n可用属性（? 表示可选，原生属性已节选）' : '',
    item.props.length > 1 ? '同一次调用只能选用一个重载。' : '',
    ...groups,
    item.example ? '\n参考示例\n' + item.example.trim() : '',
    '\n验收要求',
    acceptance[item.name] ?? '对照需求验证主要交互与边界状态，并为关键行为补充测试。',
    '只用当前版本声明支持的属性。运行消费项目的 TypeScript 类型检查和相关测试，说明未验证的部分。',
    '源码：' + item.file,
  ]
    .filter(Boolean)
    .join('\n');
}

export function CopyForAI({ item }: { item: Item }) {
  return <Copy label="复制给 AI" text={promptFor(item)} className="lib-ai-copy" />;
}

function Diagram() {
  return (
    <svg className="lib-ai-diagram" viewBox="0 0 292 116" fill="none" aria-hidden="true">
      <defs>
        <pattern id="ai-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="1.05" fill="currentColor" opacity=".28" />
        </pattern>
      </defs>
      <path fill="url(#ai-dots)" d="M0 0h292v116H0z" />
      <g stroke="currentColor" strokeWidth="1.5">
        <path
          d="M49 25h28c25 0 17 33 40 33h81c24 0 15-33 43-33h14M49 91h28c25 0 17-33 40-33h81c24 0 15 33 43 33h14M13 58h266"
          opacity=".6"
        />
        {[25, 58, 91].map((y, i) => (
          <g key={y} fill="var(--ai-surface)">
            <circle cx={i === 1 ? 13 : 49} cy={y} r="4" />
            <circle cx={i === 1 ? 279 : 255} cy={y} r="4" />
          </g>
        ))}
      </g>
      <g transform="translate(145 58) rotate(-9)">
        <rect
          x="-33"
          y="-29"
          width="66"
          height="66"
          rx="16"
          stroke="currentColor"
          fill="var(--ai-surface)"
        />
        <rect x="-26" y="-36" width="66" height="66" rx="16" fill="#2457df" />
        <path
          d="m-1-10-10 9 10 9m16-18 10 9-10 9m-4-24L4 14"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39-49q1 15 15 16-14 1-15 16-1-15-15-16 14-1 15-16Z"
          fill="#75adff"
          stroke="var(--ai-surface)"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

function Picker({ items }: { items: Item[] }) {
  const [query, setQuery] = useState(scenarios[0]);
  const [selected, select] = useState('');
  const hits = searchComponents(items, query).slice(0, 4);
  const item = hits.find((x) => x.name === selected) ?? hits[0];
  const text = item ? promptFor(item, query.trim()) : '';
  function change(value: string) {
    setQuery(value);
    select('');
  }
  return (
    <section className="lib-ai-result" aria-label="组件选型">
      <div className="lib-ai-picker">
        <h2>用一句需求找组件</h2>
        <label className="lib-ai-search">
          <svg
            viewBox="0 0 24 24"
            width="19"
            height="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            type="search"
            aria-label="描述需求"
            value={query}
            placeholder="例如，给订单表格加上筛选"
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <div className="lib-ai-suggestions">
          {scenarios.map((s) => (
            <button key={s} aria-pressed={query === s} onClick={() => change(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="lib-ai-match" aria-live="polite" aria-atomic="true">
          {item ? (
            <>
              <a href={'#/api/' + item.name}>
                {item.name}
                <span>查看 API →</span>
              </a>
              <p>{item.description}</p>
            </>
          ) : (
            <p>
              {query.trim()
                ? '没有找到匹配项。试试组件名，或换个关键词。'
                : '输入需求或选择上面的例子，查看推荐组件。'}
            </p>
          )}
        </div>
        {hits.length > 1 && (
          <div className="lib-ai-alternatives">
            <span>切换组件</span>
            {hits.map((c) => (
              <button key={c.name} aria-pressed={c === item} onClick={() => select(c.name)}>
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="lib-ai-preview">
        <div>
          <h2>给 AI 的提示词</h2>
          {item && <Copy key={text} text={text} label="复制给 AI" className="lib-ai-copy" />}
        </div>
        {item ? (
          <pre key={text} tabIndex={0} role="region" aria-label="提示词预览">
            {text}
          </pre>
        ) : (
          <p>选定组件后，这里会显示属性、示例和验收要求。</p>
        )}
      </div>
    </section>
  );
}

export default function AiGuide({ items }: { items: Item[] }) {
  return (
    <article className="lib-wrap lib-ai">
      <header>
        <div>
          <div className="lib-eyebrow">开发指南　/　v{catalog.version}</div>
          <h1>AI 接入</h1>
          <p>
            先选组件，再把真实的属性和示例交给编程助手。{items.length}{' '}
            个组件条目均在本地检索，输入不会上传。
          </p>
        </div>
        <Diagram />
      </header>
      <Picker items={items} />
      <section className="lib-ai-files">
        <h2>下载组件文档</h2>
        <p>把文件添加到助手的项目上下文，或直接复制组件详情页里的提示词。</p>
        <div>
          {files.map(([file, label, note]) => (
            <a href={'./' + file} download={file} key={file}>
              <strong>{label}</strong>
              <span>{note}</span>
              <code>{file}</code>
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4" />
              </svg>
            </a>
          ))}
        </div>
      </section>
      <section className="lib-ai-tools">
        <h2>命令行查询</h2>
        <p>在源码仓库安装依赖后，依次查找组件、核对单选与多选的 value 类型、读取示例。</p>
        <Code title="终端" text={cli} />
      </section>
      <section className="lib-ai-tools" id="ai-mcp">
        <h2>通过 MCP 查询</h2>
        <p>
          构建完成后，复制配置到支持 stdio 的客户端。把示例路径换成仓库内{' '}
          <code>scripts/mcp.mjs</code> 的绝对路径。服务可以读取组件源码，请只连接可信客户端。
        </p>
        <Code title="JSON" text={mcp} />
        <p>
          先用 <code>search_components</code> 查用途，再把组件名传给{' '}
          <code>get_component_api</code> 和 <code>get_component_examples</code>。用{' '}
          <code>validate_component_usage</code> 检查属性名后，还要运行 TypeScript 检查。
        </p>
        <nav aria-label="AI 接入专栏" className="lib-related">
          <a href="#/read/62">第 62 篇 · 探索全部 9 个 MCP 工具 →</a>
          <a href="#/read/63">第 63 篇 · 检验助手拿到的组件说明 →</a>
          <a href="#/read/88">第 88 篇 · 从一句需求到能编译的代码 →</a>
        </nav>
      </section>
    </article>
  );
}
