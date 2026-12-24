const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const prism = require('prismjs');
require('prismjs/components/')([
  'typescript',
  'jsx',
  'tsx',
  'bash',
  'json',
  'yaml',
  'markdown',
  'diff',
]);
const md = require('markdown-it')({
  html: false,
  linkify: false,
  highlight(src, lang) {
    const grammar = prism.languages[lang === 'sh' ? 'bash' : lang];
    return grammar ? prism.highlight(src, grammar, lang) : '';
  },
});
const read = (file) => fs.readFileSync(file, 'utf8');
const load = (file) => JSON.parse(read(file));
const src = 'site/handbook/',
  out = 'docs-dist/';
const write = (file, s) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, s);
};
const json = (file, obj) => write(file, JSON.stringify(obj));
const base = (process.env.AIDEAL_SITE_URL || 'https://ui.wliang.bond/').replace(/\/?$/, '/');
// The URL is also embedded in copyable shell commands and TSX examples.
assert.match(base, /^https:\/\/[\w.-]+(?:\/[\w.-]+)*\/$/, 'Invalid AIDEAL_SITE_URL');
const map = load(src + 'components-map.json');
const catalog = load('dist/components.json');
const apis = catalog.exports.filter((x) => x.kind === 'component');
assert.deepEqual(Object.keys(map).sort(), apis.map((x) => x.name).sort());
const toc = load(src + 'lessons.json');
const readLink = (n) => '#/read/' + String(n).padStart(3, '0');
const meta = toc.map(({ id, t, s, title, goal, bridge }) => ({
  id,
  t,
  s,
  title,
  goal,
  bridge,
  names: Object.keys(map).filter((k) => map[k][0] === Number(id)),
}));
assert.equal(meta.length, 126);
const topicId = (entry) => {
  const i = map[entry.name]?.[0];
  delete entry.related;
  delete entry.article;
  if (i) entry.article = base + readLink(i);
};
for (const item of catalog.exports) {
  topicId(item);
  if (!item.example) continue;
  const initial = item.example;
  item.example = initial
    .replace('https://github.com/ideal-team/aideal-ui">仓库', 'https://react.dev/">React 文档')
    .replace('https://example.org/orders/42', base + 'orders.html')
    .replace('样例地址（请替换为自己的站点）', '打开订单工作台')
    .replace("href:'/history'", "href:'./orders.html'")
    .replace("href: '/orders'", "href: './orders.html'")
    .replace("label:'客服入口', href:'#support'", "label:'客服备注', href:'#support'")
    .replace("label:'历史订单'", "label:'订单工作台'")
    .replace(
      '<h2 id="history">订单历史</h2>',
      '<h2 id="history">订单历史</h2><p>10:25　订单已创建</p><p>10:36　已确认发票信息</p>',
    );
  if (item.example !== initial && item.kind === 'component')
    write('.generated/demos/api-' + item.name + '.tsx', item.example);
}
const cov = load('dist/coverage.json');
cov.topics.forEach(topicId);
write(out + 'components.json', JSON.stringify(catalog, null, 2));
write(out + 'coverage.json', JSON.stringify(cov, null, 2));
const quick = [
  '# AiDeal UI',
  '',
  'React 19 · ' + catalog.name + '@' + catalog.version,
  '',
  '在应用入口引入 import "aideal-ui/style.css"。',
  '',
  ...catalog.exports.map((x) =>
    x.kind === 'component'
      ? '- [' + x.name + '](' + base + '#/api/' + x.name + ')　' + x.description
      : '- ' + x.name + '　' + x.description,
  ),
].join('\n');
const full = apis
  .map((x) =>
    [
      '## ' + x.name,
      x.description,
      base + '#/api/' + x.name,
      ...x.props.map(
        (g, i) =>
          (x.props.length > 1 ? '重载 ' + (i + 1) + '\n' : '') +
          g
            .map(
              (a) =>
                '- ' +
                a.name +
                (a.required ? '' : '?') +
                '  ' +
                a.type +
                (a.description ? '　' + a.description : ''),
            )
            .join('\n'),
      ),
      x.members.length ? '关联成员　' + x.members.map((m) => x.name + '.' + m).join('、') : '',
      '~~~tsx\n' + x.example.trim() + '\n~~~',
    ]
      .filter(Boolean)
      .join('\n\n'),
  )
  .join('\n\n');
write(out + 'llms.txt', quick + '\n');
write(out + 'llms-full.txt', quick + '\n\n' + full + '\n');
const to = md.utils.escapeHtml;
md.renderer.rules.table_open = () => '<div class="lib-table-scroll"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';
const openLink = md.renderer.rules.link_open;
md.renderer.rules.link_open = (tokens, idx, o, env, self) => {
  const tk = tokens[idx],
    link = tk.attrGet('href');
  if (/^https?:/.test(link)) {
    tk.attrSet('target', '_blank');
    tk.attrSet('rel', 'noopener noreferrer');
  } else throw new Error('Unexpected cross-link ' + link);
  return openLink ? openLink(tokens, idx, o, env, self) : self.renderToken(tokens, idx, o);
};
const fence = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, idx, o, env, self) => {
  const block = tokens[idx],
    lang = block.info.trim().split(/\s/)[0] || 'text';
  const html = fence(tokens, idx, o, env, self),
    count = block.content.trimEnd().split('\n').length;
  const display =
    count > 48
      ? '<details><summary>展开 ' + count + ' 行代码</summary>' + html + '</details>'
      : html;
  return (
    '<div class="lesson-code"><div class="code-tools"><span>' +
    to(block.meta?.filename || lang) +
    '</span><button type="button">复制代码</button></div>' +
    display +
    '</div>'
  );
};
const bodies = meta.map((r, index) => {
  assert.equal(r.id, String(index + 1).padStart(3, '0'));
  let body = read(src + 'lessons/' + r.id + '.md').trim();
  const tokens = md.parse(body, {}),
    headings = [];
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.type === 'heading_open' && tk.tag === 'h2') {
      tk.attrSet('id', 'part-' + headings.length);
      headings.push(tokens[i + 1].content.replace(/[\x60*_]/g, ''));
    }
    if (tk.type === 'fence' && i >= 3 && tokens[i - 3].type === 'paragraph_open') {
      let label = tokens[i - 2].content.match(/^\*\*\x60([^\x60]+)\x60\*\*$/)?.[1];
      if (label) {
        tk.meta = { filename: label };
        for (let j = i - 3; j < i; j++) {
          tokens[j].hidden = true;
          tokens[j].children = [];
        }
      }
    }
  }
  const html = md.renderer.render(tokens, md.options, {});
  assert.ok(headings.length && html.includes('<pre>') && html.length > 500, r.id);
  assert.ok(
    !/第一版|第二版|浏览第二版|阅读第二版|拼凑|回看第一版|github\.com\/ideal-team|\/Users\//.test(
      html,
    ),
    r.id + ' please check public copy',
  );
  return { html, headings };
});
// Each response contains one lesson. Fingerprint the directory to avoid mixing stale tabs with new builds.
const stamp = require('node:crypto')
  .createHash('sha256')
  .update(JSON.stringify(bodies))
  .digest('hex')
  .slice(0, 10);
const folder = 'lessons/' + stamp + '/';
for (let n = 0; n < bodies.length; n++) json(out + folder + meta[n].id + '.json', bodies[n]);
const types =
  'type Catalog={version:string;exports:{name:string;kind:string;description:string;file:string;props:{name:string;type:string;required:boolean;description:string}[][];members:string[];article?:string;example?:string}[]}';
write(
  '.generated/data.ts',
  types +
    '\nexport const siteUrl=' +
    JSON.stringify(base) +
    ';' +
    '\nexport const catalog=' +
    JSON.stringify(catalog) +
    ' as unknown as Catalog;\nexport const chapters=' +
    JSON.stringify(meta) +
    ';\nexport const mapping:Record<string,number[]>=' +
    JSON.stringify(map) +
    ';\nexport const folder=' +
    JSON.stringify(folder) +
    ';\n',
);
for (const file of ['orders.html', 'assistant.html', 'preview.html', 'preview.js', 'preview.css'])
  write(out + file, read(src + 'examples/' + file));
// Compatibility only. Never render a second site shell.
for (const [file, route] of Object.entries({
  'index.html': '',
  'orders.html': 'orders.html',
  'assistant.html': 'assistant.html',
  'preview.html': 'preview.html',
  'tokens.html': '#/read/014',
})) {
  const dest = route
    ? JSON.stringify('../' + route)
    : "'../#/read/'+(/^#(00[1-9]|0[1-9][0-9]|1[01][0-9]|12[0-6])$/.test(location.hash)?location.hash.slice(1):'001')";
  write(
    out + 'v2/' + file,
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>AiDeal UI</title><script>location.replace(' +
      dest +
      ')</script><a href="../#/read">开发专栏</a></html>',
  );
}
console.log(
  'AiDeal UI • ' + apis.length + ' components • ' + meta.length + ' lessons • ' + folder,
);
