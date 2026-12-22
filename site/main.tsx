import React, { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, Button, Switch, Modal, ErrorBoundary } from 'aideal-ui';
import 'aideal-ui/style.css';
import { chapters, catalog } from '../.generated/data';
import { demos } from '../.generated/demos';
import { components as liveComponents } from '../.generated/demos/components';
import Showcase from './Showcase';
import './site.css';
const github = 'https://github.com/ideal-team/aideal-ui';
const components = catalog.exports.filter((x) => x.kind === 'component');
const groups: Record<string, string> = {
  controls: '数据录入',
  data: '数据展示',
  navigation: '导航',
  surface: '反馈与交互',
  ai: 'AI 对话',
  extras: '日期与媒体',
  advanced: '高级交互',
};
const group = (c: (typeof components)[number]) => groups[c.file.split('/')[1]] ?? '基础与布局';
const href = (file: string) => '#/read/' + file.split('-')[0];
const apiLink = (name: string) => '#/api/' + name;
const allResults = [
  ...components.map((c) => ({ href: apiLink(c.name), label: c.name, detail: c.description })),
  ...chapters.map((c) => ({ href: href(c.file), label: c.title, detail: '专栏' })),
];
function Mark() {
  return (
    <svg viewBox="0 0 38 34" aria-hidden="true" width="35" height="32">
      <path fill="currentColor" d="M1 31 15 3h10L11 31Z" />
      <path fill="#72a2ff" d="M17 31 27 11l10 20Z" />
    </svg>
  );
}
function Find({ close }: { close: () => void }) {
  const [q, set] = useState('');
  const list = allResults
    .filter((x) => (x.label + x.detail).toLowerCase().includes(q.trim().toLowerCase()))
    .slice(0, 10);
  return (
    <Modal open title="搜索组件和专栏" footer={null} onCancel={close}>
      <input
        className="lib-input"
        placeholder="输入组件名、用途或章节"
        aria-label="搜索关键词"
        ref={(x) => {
          if (x) requestAnimationFrame(() => x.focus());
        }}
        value={q}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && list.length) {
            location.hash = list[0].href;
            close();
          }
        }}
      />
      <div className="lib-results">
        {list.map((x) => (
          <a href={x.href} key={x.href} onClick={close}>
            {x.label}
            <small>{x.detail}</small>
          </a>
        ))}
        {!list.length && <p>没有匹配项，请换个关键词。</p>}
      </div>
    </Modal>
  );
}
function Code({ text }: { text: string }) {
  const [copied, set] = useState(false);
  const pre = useRef<HTMLPreElement>(null);
  return (
    <div className="lib-code">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set(true);
            setTimeout(() => set(false), 1300);
          } catch {
            if (pre.current) window.getSelection()?.selectAllChildren(pre.current);
          }
        }}
      >
        {copied ? '已复制' : '复制代码'}
      </button>
      <pre ref={pre} tabIndex={0} role="region" aria-label="示例代码">
        {text}
      </pre>
    </div>
  );
}
function Home() {
  const colors = ['#2457df', '#087552', '#7a40ca', '#bf4323'];
  const [tone, set] = useState(0),
    [on, enable] = useState(true),
    [radius, shape] = useState(9);
  return (
    <>
      <div className="lib-hero">
        <div className="lib-wrap lib-intro">
          <div className="lib-lead">
            <div className="lib-meta">
              <i /> REACT &nbsp;/&nbsp; TYPESCRIPT <span>v{catalog.version}</span>
            </div>
            <h1>
              AiDeal <em>UI</em>
            </h1>
            <h2>从组件源码到可运行的界面</h2>
            <p>
              在示例里试交互，在专栏里读实现。用同一份类型定义，为开发者和 AI 助手提供组件 API。
            </p>
            <div className="lib-actions">
              <a className="lib-cta" href="#/api/Button">
                浏览组件　→
              </a>
              <a href="#/read/01">阅读专栏</a>
            </div>
          </div>
          <div className="lib-poster" style={{ '--ink': colors[tone] } as React.CSSProperties}>
            <div className="lib-paper">
              <div className="lib-p-title">
                <strong>主题预览</strong>
                <button
                  onClick={() => {
                    set(0);
                    enable(true);
                    shape(9);
                  }}
                >
                  重置
                </button>
              </div>
              <div className="lib-p-row">
                <span>品牌色</span>
                <div className="lib-tones">
                  {colors.map((c, i) => (
                    <button
                      key={c}
                      aria-label={['蓝色', '绿色', '紫色', '橙色'][i]}
                      style={{ background: c }}
                      aria-pressed={tone === i}
                      onClick={() => set(i)}
                    >
                      {tone === i ? '✓' : ''}
                    </button>
                  ))}
                </div>
              </div>
              <div className="lib-p-row">
                <label htmlFor="radius">圆角</label>
                <input
                  id="radius"
                  type="range"
                  min="0"
                  max="24"
                  value={radius}
                  onChange={(e) => shape(+e.target.value)}
                />
                <code>{radius}px</code>
              </div>
              <ConfigProvider
                mode="light"
                tokens={{ primary: colors[tone], radius: radius + 'px' }}
              >
                <div className="lib-p-row">
                  启用交互
                  <Switch aria-label="启用交互" checked={on} onChange={enable} />
                </div>
                <Button
                  type="primary"
                  block
                  disabled={!on}
                  onClick={() => set((tone + 1) % colors.length)}
                >
                  切换配色
                </Button>
              </ConfigProvider>
            </div>
            <div className="lib-sticker" aria-hidden="true">
              <Mark />
            </div>
            <div className="lib-ticket" aria-hidden="true">
              <span>◆</span> {colors[tone].toUpperCase()}
            </div>
          </div>
        </div>
      </div>
      <section className="lib-wrap lib-experience">
        <div className="lib-eyebrow">PLAYGROUND</div>
        <h2>订单工作台</h2>
        <p>切换场景，体验不同组件的协作方式。数据仅保留在本次预览中。</p>
        <ConfigProvider mode="light">
          <Showcase />
        </ConfigProvider>
      </section>
      <div className="lib-wrap lib-learn">
        <div className="lib-eyebrow">UNDER THE HOOD</div>
        <h2>跟着源码学设计</h2>
        {['button', 'table-selection', 'ai-streaming']
          .map((slug) => chapters.find((x) => x.file.endsWith('-' + slug + '.md'))!)
          .filter(Boolean)
          .map((c) => (
            <a key={c.file} href={href(c.file)}>
              {c.title}
              <span>↗</span>
            </a>
          ))}
      </div>
    </>
  );
}
function Live({ file, name }: { file?: string; name?: string }) {
  const Demo = name ? liveComponents[name] : file ? demos[file] : undefined;
  if (!Demo) return null;
  return (
    <div className="lib-live">
      <div>交互示例</div>
      <ErrorBoundary
        resetKey={file}
        fallback={(_, reset) => <Button onClick={reset}>重新加载示例</Button>}
      >
        <Demo key={file} />
      </ErrorBoundary>
    </div>
  );
}
function Docs({ view, id }: { view: string; id: string }) {
  const [query, set] = useState('');
  const item = components.find((c) => c.name === id);
  const chapter = chapters.find((c) => c.file.split('-')[0] === id);
  const index = chapter ? chapters.indexOf(chapter) : -1;
  const match = (name: string) => name.toLowerCase().includes(query.toLowerCase());
  const api = view === 'api';
  const nav = api
    ? ['基础与布局', ...Object.values(groups)].map((k) => ({
        k,
        items: components
          .filter((x) => group(x) === k && match(x.name + x.description))
          .map((x) => ({ href: apiLink(x.name), name: x.name, active: x === item })),
      }))
    : [
        {
          k: '全部章节',
          items: chapters
            .filter((x) => match(x.title))
            .map((x) => ({ name: x.title, href: href(x.file), active: x === chapter })),
        },
      ];
  const aside = useRef<HTMLElement>(null);
  const prose = useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const root = prose.current;
    if (!root) return;
    const blocks = root.querySelectorAll<HTMLElement>('pre, .lib-table-scroll');
    const refresh = () => {
      for (const block of blocks) {
        if (block.scrollWidth > block.clientWidth) {
          block.tabIndex = 0;
          block.setAttribute('role', 'group');
          block.setAttribute(
            'aria-label',
            block.tagName === 'PRE' ? '可横向滚动的代码' : '可横向滚动的表格',
          );
        } else {
          block.removeAttribute('tabindex');
          block.removeAttribute('role');
          block.removeAttribute('aria-label');
        }
      }
    };
    refresh();
    const observer = new ResizeObserver(refresh);
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [chapter]);
  useEffect(() => {
    const a = aside.current?.querySelector<HTMLElement>('[aria-current]');
    if (a && aside.current) aside.current.scrollTop = a.offsetTop - 160;
  }, [id, view]);
  return (
    <div className="lib-manual lib-wrap">
      <aside ref={aside} className="lib-nav">
        <input
          type="search"
          className="lib-input"
          placeholder={api ? '筛选组件' : '筛选文章'}
          aria-label="筛选目录"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        {nav
          .filter((g) => g.items.length)
          .map((g) => (
            <div key={g.k}>
              <strong>{g.k}</strong>
              {g.items.map((x) => (
                <a key={x.href} aria-current={x.active ? 'page' : undefined} href={x.href}>
                  {x.name}
                </a>
              ))}
            </div>
          ))}
        {!nav.some((g) => g.items.length) && <p>没有找到匹配项</p>}
      </aside>
      <select
        className="lib-mobile lib-input"
        aria-label="选择章节或组件"
        value={location.hash}
        onChange={(e) => (location.hash = e.target.value)}
      >
        {nav.map((g) => (
          <optgroup key={g.k} label={g.k}>
            {g.items.map((x) => (
              <option key={x.href} value={x.href}>
                {x.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <article className="lib-article">
        {api && item ? (
          <>
            <div className="lib-eyebrow">{group(item)} / API</div>
            <h1>{item.name}</h1>
            <p>{item.description}</p>
            <div className="lib-page-links">
              {item.article && <a href={href(item.article)}>阅读配套专栏 →</a>}
              <a href={github + '/blob/main/' + item.file}>查看源码 ↗</a>
            </div>
            {item.related && item.related.length > 0 && (
              <nav aria-label="进阶示例" className="lib-related">
                {item.related.map((file) => (
                  <a key={file} href={href(file)}>
                    {chapters.find((ch) => ch.file === file)?.title}
                  </a>
                ))}
              </nav>
            )}
            <Live file={item.article} name={item.name} />
            <h2>使用示例</h2>
            <p>
              应用入口先引入 <code>import 'aideal-ui/style.css'</code>。
            </p>
            <Code text={item.example ?? ''} />
            {item.members.length > 0 && <p>关联成员　{item.members.join(' · ')}</p>}
            {item.props.map((props, i) => (
              <React.Fragment key={i}>
                <h2>属性{item.props.length > 1 ? ' · 重载 ' + (i + 1) : ''}</h2>
                <div className="lib-over">
                  <table>
                    <thead>
                      <tr>
                        <th>名称</th>
                        <th>类型</th>
                        <th>必填</th>
                      </tr>
                    </thead>
                    <tbody>
                      {props.map((p) => (
                        <tr key={p.name}>
                          <td>
                            <code>{p.name}</code>
                          </td>
                          <td>
                            {p.type}
                            {p.description && <small>{p.description}</small>}
                          </td>
                          <td>{p.required ? '是' : '否'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </React.Fragment>
            ))}
            <p>常见原生属性已节选，完整约束请查看对应版本的声明文件。</p>
          </>
        ) : chapter ? (
          <>
            <div className="lib-eyebrow">AIDEAL UI / 开发专栏</div>
            <h1>{chapter.title}</h1>
            <Live file={chapter.file} />
            <div
              ref={prose}
              className="lib-prose"
              dangerouslySetInnerHTML={{ __html: chapter.html }}
            />
            <div className="lib-page-links">
              {index > 0 && <a href={href(chapters[index - 1].file)}>← 上一篇</a>}
              {index + 1 < chapters.length && (
                <a href={href(chapters[index + 1].file)}>下一篇 →</a>
              )}
            </div>
          </>
        ) : (
          <a href="#/">返回首页</a>
        )}
      </article>
    </div>
  );
}
function Website() {
  const [path, go] = useState(location.hash),
    [find, search] = useState(false),
    [night, dark] = useState(false);
  const [, view, id] = path.split('/');
  const previous = useRef(path);
  useEffect(() => {
    const target = document.querySelector<HTMLElement>('main h1');
    document.title =
      view && target ? target.textContent + ' · AiDeal UI' : 'AiDeal UI · React 组件库';
    if (previous.current !== path && target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    previous.current = path;
  }, [path, view]);
  useEffect(() => {
    function change() {
      go(location.hash);
      search(false);
      window.scrollTo(0, 0);
    }
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        search(true);
      }
    }
    window.addEventListener('hashchange', change);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('keydown', key);
    };
  }, []);
  return (
    <ConfigProvider mode={night ? 'dark' : 'light'} className="lib-site">
      <header className="lib-header">
        <div className="lib-wrap">
          <a className="lib-word" href="#/">
            <Mark />
            AiDeal UI
          </a>
          <nav>
            <a aria-current={!view ? 'page' : undefined} href="#/">
              首页
            </a>
            <a aria-current={view === 'api' ? 'page' : undefined} href="#/api/Button">
              组件
            </a>
            <a aria-current={view === 'read' ? 'page' : undefined} href="#/read/01">
              专栏
            </a>
          </nav>
          <div className="lib-utils">
            <button className="lib-find" aria-label="搜索" onClick={() => search(true)}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="8" cy="8" r="6" />
                <path d="M13 13l5 5" />
              </svg>
              <span>搜索</span>
              <kbd>⌘ K</kbd>
            </button>
            <button aria-label="切换明暗主题" aria-pressed={night} onClick={() => dark(!night)}>
              <svg
                width="20"
                height="20"
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {night ? (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                  </>
                ) : (
                  <path fill="currentColor" d="M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z" />
                )}
              </svg>
            </button>
            <a href={github}>GitHub ↗</a>
          </div>
        </div>
      </header>
      <main>
        {view === 'api' || view === 'read' ? <Docs key={view} view={view} id={id} /> : <Home />}
      </main>
      <footer className="lib-footer lib-wrap">
        <span>AiDeal UI　·　MIT</span>
        <a href="#/api/Button">{components.length} 个组件入口</a>
        <a href="#/read/01">{chapters.length} 篇专栏</a>
        <a href={github}>GitHub ↗</a>
      </footer>
      {find && <Find close={() => search(false)} />}
    </ConfigProvider>
  );
}
createRoot(document.getElementById('root')!).render(<Website />);
