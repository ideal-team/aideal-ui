import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { chapters, folder } from '../.generated/data';
type Chapter = (typeof chapters)[number];
type Body = { html: string; headings: string[] };
export const lesson = (n: number | string) => '#/read/' + String(n).padStart(3, '0');
const num = (n: number) => String(n).padStart(2, '0');
const units = chapters
  .filter((x, i) => x.s !== chapters[i - 1]?.s)
  .map((h) => ({ ...h, list: chapters.filter((c) => c.s === h.s) }));
const aims = [
  '从一次误提交出发，明确组件的职责、适用环境和包边界。',
  '把源码变成能被别的项目安装、按需引入和检查类型的 npm 包。',
  '让颜色、字号和间距有共同来源，支持多主题、语言和布局方向。',
  '抽取受控状态、焦点管理、浮层定位和请求取消等可复用能力。',
  '用订单页串起按钮、输入、选择、布局、导航和反馈组件。',
  '实现表单校验、虚拟滚动、跨页选择、树形数据和弹层交互。',
  '在真实浏览器中检查键盘操作、首屏交互、内存和包体积。',
  '从一次破坏性变更开始，演练版本升级、迁移、发包与回退。',
  '把组件的声明、示例和反例整理成助手可检索的资料。',
  '接入 MCP 工具，检验助手能否找到合适的组件并修正类型错误。',
  '实现消息气泡、输入区、流式响应、中止操作和引用定位。',
  '让另一支团队用打好的包交付订单工作台，复查安装、退款与升级。',
];
function get<T>(key: string, init: T): T {
  try {
    return JSON.parse(localStorage.getItem('aideal-' + key) || 'null') ?? init;
  } catch {
    return init;
  }
}
function save(key: string, x: unknown) {
  try {
    localStorage.setItem('aideal-' + key, JSON.stringify(x));
  } catch {}
}
const cache = new Map<string, Body>();
function material(id: string, signal: AbortSignal) {
  return fetch('./' + folder + id + '.json', { signal }).then((res) => {
    if (!res.ok) throw Error();
    return res.json() as Promise<Body>;
  });
}
function OrderTest() {
  const [ticks, count] = useState([0, 0]);
  return (
    <section className="experiment" aria-label="订单按钮实验">
      <div className="exp-caption">
        <b>试一试　预览会提交订单吗？</b>
        <button onClick={() => count([0, 0])}>重置</button>
      </div>
      <div>
        {['默认行为', '指定按钮类型'].map((name, n) => (
          <form
            key={name}
            className={n ? 'fixed' : 'original'}
            onSubmit={(e) => {
              e.preventDefault();
              count((v) => v.map((x, i) => (i === n ? x + 1 : x)));
            }}
          >
            <div>
              <strong>{name}</strong>
              <span>¥128.00</span>
            </div>
            <div>
              <button type={n ? 'button' : 'submit'}>预览订单</button>
              <button type="submit">提交订单</button>
            </div>
            <div>
              <span>表单提交</span>
              <output aria-live="polite">{ticks[n]} 次</output>
            </div>
            <details>
              <summary>查看预览按钮的原生 HTML</summary>
              <code>{'<button type="' + (n ? 'button' : 'submit') + '">预览订单</button>'}</code>
            </details>
          </form>
        ))}
      </div>
    </section>
  );
}
const jump = (index: number) =>
  document.getElementById('part-' + index)?.scrollIntoView({ block: 'start' });
function Article({
  chapter: c,
  done,
  toggle,
}: {
  chapter: Chapter;
  done: boolean;
  toggle: () => void;
}) {
  const [body, update] = useState(cache.get(c.id));
  const [error, failed] = useState(false),
    [attempt, retry] = useState(0);
  const [size, resize] = useState(get('size', 17));
  const [current, mark] = useState(0);
  const prose = useRef<HTMLDivElement>(null);
  const n = Number(c.id),
    prev = chapters[n - 2],
    next = chapters[n];
  const demo =
    n >= 18 && n <= 21
      ? ['preview.html', '试一试主题与语言']
      : n === 96 || n === 119 || n === 120 || n === 124
        ? ['assistant.html', '打开组件助手']
        : n >= 121 && n <= 126
          ? ['orders.html', '打开订单工作台']
          : null;
  useEffect(() => {
    save('last', c.id);
    if (cache.has(c.id)) return;
    const controller = new AbortController();
    failed(false);
    material(c.id, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        if (cache.size > 10) cache.delete(cache.keys().next().value!);
        cache.set(c.id, result);
        update(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) failed(true);
      });
    return () => controller.abort();
  }, [c, attempt]);
  useEffect(() => {
    const root = prose.current;
    if (!body || !root) return;
    const hs = Array.from(root.querySelectorAll('h2'));
    let frame = 0;
    const sync = () => {
      frame = 0;
      let i = 0;
      for (const h of hs) {
        if (h.getBoundingClientRect().top > 145) break;
        i++;
      }
      mark(Math.max(0, i - 1));
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const opening = () =>
      root.querySelectorAll('details:not([open])').forEach((d) => {
        d.setAttribute('data-folded', '');
        d.setAttribute('open', '');
      });
    const closing = () =>
      root.querySelectorAll('[data-folded]').forEach((d) => {
        d.removeAttribute('data-folded');
        d.removeAttribute('open');
      });
    const refresh = () => {
      root.querySelectorAll<HTMLElement>('pre,.lib-table-scroll').forEach((el) => {
        if (el.scrollWidth > el.clientWidth) {
          el.tabIndex = 0;
          el.setAttribute('role', 'group');
          el.setAttribute(
            'aria-label',
            el.matches('pre') ? '横向滚动查看代码' : '横向滚动查看表格',
          );
        } else {
          el.removeAttribute('tabindex');
          el.removeAttribute('role');
          el.removeAttribute('aria-label');
        }
      });
      scroll();
    };
    const observer = new ResizeObserver(refresh);
    refresh();
    observer.observe(root);
    const copy = async (e: MouseEvent) => {
      const button = (e.target as HTMLElement).closest('button');
      const code = button?.closest('.lesson-code')?.querySelector('pre code');
      if (!button || !code) return;
      try {
        await navigator.clipboard.writeText(code.textContent || '');
        button.textContent = '已复制';
      } catch {
        const details = code.closest('details');
        if (details) details.open = true;
        window.getSelection()?.selectAllChildren(code);
        button.textContent = '已选中';
      }
      window.setTimeout(() => (button.textContent = '复制代码'), 1600);
    };
    root.addEventListener('click', copy);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('beforeprint', opening);
    window.addEventListener('afterprint', closing);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.removeEventListener('click', copy);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('beforeprint', opening);
      window.removeEventListener('afterprint', closing);
    };
  }, [body]);
  return (
    <>
      <article className="lib-article hand-article">
        <div className="hand-head">
          <div className="lib-eyebrow">
            <a href="#/read">开发专栏</a>　/　第 {c.id} 课
          </div>
          <div className="read-tools">
            <button
              aria-label="切换字号"
              onClick={() => {
                const value = size === 17 ? 19 : size === 19 ? 21 : 17;
                resize(value);
                save('size', value);
              }}
            >
              Aa
            </button>
            <button onClick={() => window.print()}>打印</button>
          </div>
        </div>
        <h1>{c.t}</h1>
        <p className="lesson-intro">{c.bridge}</p>
        {body && (
          <details className="mini-toc">
            <summary>本课目录</summary>
            {body.headings.map((t, i) => (
              <button
                key={i}
                onClick={(e) => {
                  e.currentTarget.closest('details')!.open = false;
                  jump(i);
                }}
              >
                {t}
              </button>
            ))}
            {c.names.map((name) => (
              <a key={name} href={'#/api/' + name}>
                {name} 组件用法 →
              </a>
            ))}
          </details>
        )}
        <div className="objective">
          <b>本课目标</b>
          <span>{c.goal}</span>
        </div>
        {n === 1 && <OrderTest />}
        {demo && (
          <div>
            <a className="lesson-demo" href={'./' + demo[0]}>
              {demo[1]}　→
            </a>
          </div>
        )}
        {body ? (
          <Text key={c.id} content={body.html} root={prose} size={size} />
        ) : error ? (
          <p role="alert">
            正文加载失败。<button onClick={() => retry(attempt + 1)}>重新加载</button>　
            <button onClick={() => location.reload()}>刷新本课</button>
          </p>
        ) : (
          <p role="status">正在加载正文…</p>
        )}
        {body && (
          <>
            <div className="lesson-end">
              <button className="action-check" aria-pressed={done} onClick={toggle}>
                {done ? '✓　已完成本课' : '标记本课已完成'}
              </button>
              <span>{n === 126 ? '课程终点' : n + ' / ' + chapters.length}</span>
            </div>
            <nav className="lesson-pages" aria-label="相邻课程">
              <a href={prev ? lesson(prev.id) : '#/read'}>
                <small>←　{prev ? '上一课' : '专栏目录'}</small>
                {prev ? prev.t : '从零构建 React 组件库'}
              </a>
              <a href={next ? lesson(next.id) : '#/read'}>
                <small>{next ? '下一课' : '回到目录'}　→</small>
                {next ? next.t : '回顾学习进度'}
              </a>
            </nav>
          </>
        )}
      </article>
      <aside className="hand-outline">
        {body && (
          <>
            <b>本课目录</b>
            <nav aria-label="本课目录">
              {body.headings.map((t, i) => (
                <button
                  key={i}
                  aria-current={current === i ? 'location' : undefined}
                  onClick={() => jump(i)}
                >
                  {t}
                </button>
              ))}
            </nav>
          </>
        )}
        {c.names.length > 0 && (
          <details className="hand-api" open={c.names.length < 5}>
            <summary>组件用法 · {c.names.length}</summary>
            {c.names.map((name) => (
              <a key={name} href={'#/api/' + name}>
                {name} →
              </a>
            ))}
          </details>
        )}
        <details className="hand-note">
          <summary>如何跟做</summary>
          <p>
            使用 Node.js 22 和 npm 10，从空目录写自己的组件库。课内的 <code>@aideal/ui</code>{' '}
            随实验逐步实现。接入现成的 <code>aideal-ui</code> 时，请按
            <a href="#/api/Button">组件文档</a>选用属性。
          </p>
        </details>
      </aside>
    </>
  );
}
// Preserve the user's code folding and selection while the active heading changes.
const Text = React.memo(function Text({
  content,
  size,
  root,
}: {
  content: string;
  size: number;
  root: React.RefObject<HTMLDivElement | null>;
}) {
  const html = React.useMemo(() => ({ __html: content }), [content]);
  return (
    <div
      ref={root}
      className="lib-prose"
      style={{ fontSize: size }}
      dangerouslySetInnerHTML={html}
    />
  );
});
function Overview({ progress }: { progress: Set<string> }) {
  const last = chapters.find((c) => c.id === get('last', ''));
  const resume =
    last && progress.has(last.id)
      ? chapters.find((c) => +c.id > +last.id && !progress.has(c.id)) || last
      : last;
  const [q, search] = useState('');
  const query = q.toLowerCase().trim();
  const filtered = units
    .map((g) => ({ ...g, list: g.list.filter((c) => matches(c, query)) }))
    .filter((g) => g.list.length);
  return (
    <div className="lib-wrap overview">
      <header className="outline-lead">
        <svg className="pages-art" aria-hidden="true" viewBox="0 0 270 250" fill="none">
          <g transform="rotate(12 135 125)">
            <rect x="62" y="30" width="166" height="202" rx="16" fill="#2457df" />
            <rect
              x="51"
              y="21"
              width="166"
              height="202"
              rx="16"
              fill="#99b8ff"
              stroke="#527fed"
            />
            <rect
              x="40"
              y="12"
              width="166"
              height="202"
              rx="16"
              fill="#fff"
              stroke="#bad1ff"
              strokeWidth="1.5"
            />
            <path d="M41 56h164" stroke="#c3d5fd" />
            <circle cx="60" cy="34" r="4" fill="#2457df" />
            <circle cx="74" cy="34" r="4" fill="#86a7f7" />
            <circle cx="88" cy="34" r="4" fill="#d2e0fa" />
            <path
              d="M74 90H169M74 112H141M74 135H157M74 157H120"
              stroke="#d7e4fd"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M74 90H110M74 135H95"
              stroke="#4270ed"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </g>
          <g transform="translate(136 119) rotate(-7 50 40)">
            <rect width="98" height="78" rx="15" fill="#2457df" />
            <path
              d="M32 27 19 39l13 12m34-24 13 12-13 12M55 20 43 58"
              stroke="#fff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
        <div className="lib-eyebrow">
          开发专栏　/　{units.length} 章　·　{chapters.length} 课
        </div>
        <h1>从零构建 React 组件库</h1>
        <p>
          从一次订单误提交开始，亲手实现组件、搭建测试、发布 npm
          包，再让编程助手学会使用它。最后，用自己的组件库交付一套订单工作台。
        </p>
        <div className="lib-actions">
          <a className="lib-cta" href={lesson(resume?.id || 1)}>
            {resume ? '继续阅读 · ' + resume.id : '从第 001 课开始'}　→
          </a>
          <a href="./orders.html">体验最终项目</a>
        </div>
        <details className="prepare">
          <summary>跟做前需要准备什么？</summary>
          <p>
            你需要会写 React 组件，了解 TypeScript，备好 Node.js 22 和 npm
            10。从一个空目录开始，逐课保留自己的代码。第 005 课起，你将用 <code>@aideal/ui</code>{' '}
            给练习工程命名。日常项目接入 <code>aideal-ui</code> 时，可在组件文档查阅完整 API。
          </p>
        </details>
      </header>
      <section className="outline-board">
        <header>
          <h2>课程目录</h2>
          <span>
            已完成 {progress.size} / {chapters.length}
          </span>
          <input
            className="lib-input"
            type="search"
            placeholder="查课号、组件或主题"
            aria-label="搜索课程"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </header>
        {filtered.map((g) => (
          <details className="outline-unit" key={g.s} open={!!query || g.s === (resume?.s || 1)}>
            <summary>
              <span>{num(g.s)}</span>
              <div>
                <strong>{g.title}</strong>
                <p>{aims[g.s - 1]}</p>
              </div>
              <small>{g.list.length} 课</small>
            </summary>
            {g.list.map((x) => (
              <a key={x.id} href={lesson(x.id)}>
                <span>{x.id}</span>
                {x.t}
                {progress.has(x.id) && <small>✓</small>}
              </a>
            ))}
          </details>
        ))}
        {!filtered.length && <p>没有找到对应的课程，试试“按钮”或“034”。</p>}
      </section>
    </div>
  );
}
export const matches = (x: Chapter, q: string) =>
  !q ||
  (/^\d{1,3}$/.test(q)
    ? +x.id === +q
    : (x.t + x.title + x.goal + x.names.join(' ')).toLowerCase().includes(q));
export default function Course({ id }: { id?: string }) {
  const chapter = chapters[Number(id) - 1];
  const [filter, search] = useState('');
  const [progress, set] = useState(
    new Set(get<string[]>('done', []).filter((x) => chapters.some((c) => c.id === x))),
  );
  const q = filter.trim().toLowerCase();
  const courseList = useRef<HTMLDivElement>(null);
  const [open, expand] = useState<number[]>([chapter?.s]);
  useLayoutEffect(() => {
    if (chapter) {
      search('');
      expand([chapter.s]);
    }
  }, [chapter]);
  useLayoutEffect(() => {
    const root = courseList.current;
    const active = root?.querySelector<HTMLElement>('[aria-current]');
    if (root && active && !q && open.includes(chapter.s))
      root.scrollTop = active.offsetTop - root.clientHeight * 0.36;
  }, [id, chapter, q]);
  if (!chapter) return <Overview progress={progress} />;
  const toggle = () => {
    const updated = new Set(progress);
    if (!updated.delete(chapter.id)) updated.add(chapter.id);
    set(updated);
    save('done', [...updated]);
  };
  const filtered = units
    .map((g) => ({ ...g, list: g.list.filter((x) => matches(x, q)) }))
    .filter((g) => g.list.length);
  return (
    <div className="lib-wrap lib-manual hand-reader">
      <aside className="lib-nav hand-nav" aria-label="专栏目录">
        <div className="hand-start">
          <a href="#/read">课程目录</a>
          <span>已完成 {progress.size} / 126</span>
          <progress value={progress.size} max={126} aria-label="学习进度" />
          <input
            className="lib-input"
            type="search"
            placeholder="筛选课号、组件或主题"
            aria-label="筛选课程"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="hand-lessons" ref={courseList}>
          {filtered.map((g) => (
            <details key={g.s} open={!!q || open.includes(g.s)}>
              <summary
                onClick={(e) => {
                  e.preventDefault();
                  if (!q)
                    expand(open.includes(g.s) ? open.filter((x) => x !== g.s) : [...open, g.s]);
                }}
              >
                <span>{num(g.s)}</span>
                {g.title}
              </summary>
              {g.list.map((x) => (
                <a
                  href={lesson(x.id)}
                  aria-current={x === chapter ? 'page' : undefined}
                  key={x.id}
                >
                  <small>{progress.has(x.id) ? '✓' : x.id}</small>
                  {x.t}
                </a>
              ))}
            </details>
          ))}
          {!filtered.length && <p>没有找到对应课程。</p>}
        </div>
      </aside>
      <select
        className="lib-mobile lib-input"
        aria-label="选择课程"
        value={chapter.id}
        onChange={(e) => (location.hash = lesson(e.target.value))}
      >
        {units.map((g) => (
          <optgroup label={num(g.s) + '　' + g.title} key={g.s}>
            {g.list.map((x) => (
              <option key={x.id} value={x.id}>
                {x.id}　{x.t}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <Article
        key={chapter.id}
        chapter={chapter}
        done={progress.has(chapter.id)}
        toggle={toggle}
      />
    </div>
  );
}
