import React, { useEffect, useRef, useState } from 'react';
import { catalog } from '../.generated/data';
import { searchComponents } from '../scripts/component-search.mjs';
import { promptFor } from '../scripts/ai-prompt.mjs';
import { ModelPreview, modelName, requestModel } from './ModelPreview';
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

export function CopyForAI({ item }: { item: Item }) {
  return (
    <Copy label="复制给 AI" text={promptFor(catalog.version, item)} className="lib-ai-copy" />
  );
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

type Pick = { name: string; reason: string };

function Picker({ items }: { items: Item[] }) {
  const [query, setQuery] = useState(scenarios[0]);
  const [selected, select] = useState('');
  const [picks, setPicks] = useState<Pick[]>([]);
  const [finding, setFinding] = useState(false);
  const [notice, setNotice] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const hits = picks.length
    ? picks.flatMap((pick) => items.filter((x) => x.name === pick.name))
    : searchComponents(items, query).slice(0, 4);
  const item = items.find((x) => x.name === selected) ?? hits[0];
  const reason = picks.find((p) => p.name === item?.name)?.reason;
  const text = item ? promptFor(catalog.version, item, query.trim()) : '';
  function stop() {
    active.current?.abort();
    setFinding(false);
  }
  function change(value: string) {
    stop();
    setPicks([]);
    setNotice('');
    setQuery(value);
    select('');
  }
  async function recommend() {
    const controller = new AbortController();
    active.current = controller;
    setFinding(true);
    setNotice('');
    try {
      const res = await requestModel('/api/recommend', { task: query.trim() }, controller.signal);
      const { picks } = (await res.json()) as { picks: Pick[] };
      if (controller.signal.aborted) return;
      const matches = picks.filter((p) => items.some((x) => x.name === p.name));
      if (matches.length) {
        select('');
        setPicks(matches);
      } else setNotice('模型没有找到合适的组件，保留当前结果。');
    } catch (error) {
      if (!controller.signal.aborted)
        setNotice(
          error instanceof Error && error.name === 'Error'
            ? error.message
            : '推荐中断，保留当前结果。',
        );
    } finally {
      if (!controller.signal.aborted) setFinding(false);
    }
  }
  return (
    <section className="lib-ai-result" aria-label="组件选型">
      <div className="lib-ai-picker">
        <div className="lib-ai-picker-heading">
          <h2>用一句需求找组件</h2>
          {modelName && <span className="lib-ai-model">{modelName}</span>}
        </div>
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
            maxLength={1000}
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
        {modelName && (
          <div className="lib-ai-recommend">
            <button
              className="lib-ai-ask"
              disabled={!query.trim()}
              onClick={finding ? stop : recommend}
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                width="17"
                height="17"
                aria-hidden="true"
              >
                <path d="M10 3c1.1 6.4 2.5 7.9 9 9-6.5 1.1-7.9 2.6-9 9-1.1-6.4-2.5-7.9-9-9 6.5-1.1 7.9-2.6 9-9ZM19 0l1.2 3.8L24 5l-3.8 1.2L19 10l-1.2-3.8L14 5l3.8-1.2Z" />
              </svg>
              {finding ? '停止推荐' : '让模型选组件'}
            </button>
            {picks.length ? <button onClick={() => change(query)}>恢复本地匹配</button> : null}
            <span role="status">
              {finding ? '正在比较组件…' : picks.length ? '模型推荐' : '本地匹配'}
            </span>
          </div>
        )}
        {notice && (
          <p className="lib-ai-warning" role="alert">
            {notice}
          </p>
        )}
        <div className="lib-ai-match" aria-live="polite" aria-atomic="true">
          {item ? (
            <>
              <a href={'#/api/' + item.name}>
                {item.name}
                <span>查看 API →</span>
              </a>
              <p>{item.description}</p>
              {reason && <p className="lib-ai-reason">{reason}</p>}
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
              <button
                key={c.name}
                aria-pressed={c === item}
                onClick={() => {
                  stop();
                  select(c.name);
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
        {modelName && query.trim() && !hits.length && (
          <label className="lib-ai-manual">
            手动指定组件
            <select
              value={selected}
              onChange={(e) => {
                stop();
                select(e.target.value);
              }}
            >
              <option value="">选择组件</option>
              {items.map(({ name }) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        )}
        {modelName && (
          <p className="lib-ai-notice">
            仅点击推荐或生成时向硅基流动发送需求和组件资料，可能产生费用。请勿输入敏感信息。
          </p>
        )}
      </div>
      <ModelPreview
        key={item?.name + ':' + query.trim()}
        component={item?.name}
        task={query.trim()}
        prompt={text}
      />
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
            在本地检索 {items.length} 个组件条目。
            {modelName
              ? '也可以让模型推荐组件、生成 TSX 并检查类型。'
              : '可复制提示词，或启动本地服务接入模型。'}
          </p>
        </div>
        <Diagram />
      </header>
      <Picker items={items} />
      {!modelName && (
        <details className="lib-ai-setup">
          <summary>如何接入模型，在这里生成代码？</summary>
          <p>
            当前为离线模式。把源码仓库的 <code>.env.example</code> 复制为 <code>.env.local</code>
            ，在本机配置模型密钥。安装依赖后执行以下命令，从终端输出的地址进入。
          </p>
          <Code title="终端" text={'pnpm docs:build\npnpm ai:serve'} />
          <a href="#/read/89">阅读第 89 篇 · 接入模型并检查类型 →</a>
        </details>
      )}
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
          <a href="#/read/89">第 89 篇 · 接入模型并检查类型 →</a>
        </nav>
      </section>
    </article>
  );
}
