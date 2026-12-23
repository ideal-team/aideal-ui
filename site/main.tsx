import React, { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, Button, Switch, Modal, ErrorBoundary } from 'aideal-ui';
import 'aideal-ui/style.css';
import { chapters, catalog, mapping } from '../.generated/data';
import Course, { lesson } from './Course';
import { components as liveComponents } from '../.generated/demos/components';
import Showcase from './Showcase';
import './site.css';
import AiGuide, { CopyForAI } from './AiGuide';
import { Code } from './Copy';
import './handbook.css';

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

const apiLink = (name: string) => '#/api/' + name;
const allResults = [
  { href: '#/ai', label: 'AI 接入', detail: '按需求找组件、复制提示词、查询属性和示例' },
  ...components.map((c) => ({ href: apiLink(c.name), label: c.name, detail: c.description })),
  { href: '#/read', label: '从零构建 React 组件库', detail: '开发专栏 · 课程目录' },
  ...chapters.map((c) => ({
    href: lesson(c.id),
    label: c.id + '　' + c.t,
    detail: '专栏 · ' + c.title,
    keywords: c.names.join(' '),
  })),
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
  const word = q.trim().toLowerCase();
  const list = allResults
    .filter((x) =>
      /^\d{1,3}$/.test(word)
        ? x.href.startsWith('#/read/') && Number(x.href.slice(-3)) === Number(word)
        : (x.label + x.detail + ('keywords' in x ? x.keywords : '')).toLowerCase().includes(word),
    )
    .sort((a, b) =>
      word ? Number(b.label.toLowerCase() === word) - Number(a.label.toLowerCase() === word) : 0,
    )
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
              <i /> REACT &nbsp;/&nbsp; TYPESCRIPT
            </div>
            <h1>
              AiDeal <em>UI</em>
            </h1>
            <h2>面向业务开发的 React 组件库</h2>
            <p>
              用 106 个组件搭建业务界面，直接试用交互、查阅
              API。想自己写一套组件库？从一张订单开始，跟着专栏一步步实现。
            </p>
            <div className="lib-actions">
              <a className="lib-cta" href="#/api/Button">
                浏览组件　→
              </a>
              <a href="#/read">开发专栏</a>
              <a href="#/ai">AI 接入</a>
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
        <p>创建订单，按金额排序，再试着向助手提问。操作只影响当前页面。</p>
        <ConfigProvider mode="light">
          <Showcase />
        </ConfigProvider>
      </section>
      <div className="lib-wrap lib-learn">
        <div className="lib-eyebrow">开发专栏　/　12 章 · 126 课</div>
        <h2>从零构建 React 组件库</h2>
        <p>
          先让预览按钮不再误提交，再把同一条规则写进类型、测试和 AI
          的代码示例。最后，让另一支团队用你的组件库完成退款流程。
        </p>
        <div className="lib-actions">
          <a className="lib-cta" href={lesson(1)}>
            开始第一课　→
          </a>
          <a href="#/read">查看课程目录</a>
          <a href="./orders.html">体验最终项目</a>
        </div>
      </div>
    </>
  );
}
function Live({ name }: { name: string }) {
  const Demo = liveComponents[name];
  if (!Demo) return null;
  return (
    <div
      className="lib-live"
      onClick={(event) => {
        const link = (event.target as Element).closest('a');
        const hash = link?.getAttribute('href');
        if (!hash?.startsWith('#') || hash.startsWith('#/') || event.defaultPrevented) return;
        const anchor = document.getElementById(hash.slice(1));
        if (hash === '#support' && (!anchor || anchor.getClientRects().length === 0)) {
          event.preventDefault();
          const button = Array.from(event.currentTarget.querySelectorAll('button')).find(
            (x) => x.textContent === '客服备注' && !x.closest('li'),
          );
          button?.click();
          button?.scrollIntoView({ block: 'center' });
          return;
        }
        if (anchor && event.currentTarget.contains(anchor)) {
          event.preventDefault();
          anchor.scrollIntoView({ block: 'center' });
        }
      }}
    >
      <div>交互示例</div>
      <ErrorBoundary
        resetKey={name}
        fallback={(_, reset) => <Button onClick={reset}>重新加载示例</Button>}
      >
        <Demo key={name} />
      </ErrorBoundary>
    </div>
  );
}
function Docs({ id }: { id: string }) {
  const [query, set] = useState('');
  const item = components.find((x) => x.name === id);
  const lessonId = mapping[id]?.[0];
  const nav = ['基础与布局', ...Object.values(groups)].map((k) => ({
    k,
    items: components
      .filter(
        (x) =>
          group(x) === k &&
          (x.name + x.description).toLowerCase().includes(query.trim().toLowerCase()),
      )
      .map((x) => ({ href: apiLink(x.name), name: x.name, active: x === item })),
  }));
  const aside = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = aside.current?.querySelector<HTMLElement>('[aria-current]');
    if (!node && query) set('');
    if (
      node &&
      aside.current &&
      (!aside.current.contains(document.activeElement) ||
        node.getBoundingClientRect().top < 80 ||
        node.getBoundingClientRect().bottom > innerHeight)
    )
      aside.current.scrollTop = node.offsetTop - 160;
  }, [id]);
  return (
    <div className="lib-manual lib-wrap">
      <aside ref={aside} className="lib-nav">
        <input
          type="search"
          className="lib-input"
          placeholder="筛选组件"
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
        aria-label="选择组件"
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
        {item ? (
          <>
            <div className="lib-eyebrow">{group(item)} / API</div>
            <h1>{item.name}</h1>
            <p>{item.description}</p>
            <div className="api-tools">
              <a href={lesson(lessonId)}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M12 6C8 3 5 4 2 5v14c3-1 6-2 10 1 4-3 7-2 10-1V5c-3-1-6-2-10 1v14" />
                </svg>
                实现原理 · 第 {String(lessonId).padStart(3, '0')} 课
                <span aria-hidden="true">→</span>
              </a>
              <CopyForAI key={item.name} item={item} />
            </div>
            <Live name={item.name} />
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
            <p>表中列出了常用的原生属性。完整类型可在编辑器中跳转到组件声明查看。</p>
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
    [night, dark] = useState(() => {
      try {
        return localStorage.getItem('aideal-night') === 'true';
      } catch {
        return false;
      }
    });
  const [, view, id] = path.split('/');
  const previous = useRef(path);
  React.useLayoutEffect(() => {
    if (view === 'read' && id && /^\d{1,2}$/.test(id) && +id > 0) {
      history.replaceState(null, '', lesson(id));
      go(location.hash);
    }
  }, [view, id]);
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
      <header className="lib-header" data-home={!view || undefined}>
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
            <a aria-current={view === 'read' ? 'page' : undefined} href="#/read">
              专栏
            </a>
            <a aria-current={view === 'ai' ? 'page' : undefined} href="#/ai">
              AI 接入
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
            <button
              aria-label="切换明暗主题"
              aria-pressed={night}
              onClick={() => {
                dark(!night);
                try {
                  localStorage.setItem('aideal-night', String(!night));
                } catch {}
              }}
            >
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
          </div>
        </div>
      </header>
      <main>
        {view === 'ai' ? (
          <AiGuide items={components} />
        ) : view === 'read' ? (
          <Course id={id} />
        ) : view === 'api' ? (
          <Docs id={id || 'Button'} />
        ) : (
          <Home />
        )}
      </main>
      <footer className="lib-footer lib-wrap">
        <span>AiDeal UI　·　MIT</span>
        <a href="#/api/Button">{components.length} 个组件</a>
        <a href="#/read">{chapters.length} 课 · 开发专栏</a>
        <a href="#/ai">AI 接入</a>
      </footer>
      {find && <Find close={() => search(false)} />}
    </ConfigProvider>
  );
}
createRoot(document.getElementById('root')!).render(<Website />);
