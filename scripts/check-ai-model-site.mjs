import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const html = readFileSync('docs-dist/index.html', 'utf8').replace(
  '</head>',
  '<meta name="aideal-model" content="demo-model"></head>',
);
const task = '只能从现有部门中选一个';
const prefix = "import { Select } from 'aideal-ui';\n";
const snippet = 'export default () => <Select aria-label="部门" options={[]} />;';
const line = (event) => JSON.stringify(event) + '\n';
const json =
  (body, status = 200) =>
  (res) =>
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(line(body));
const calls = [];
const errors = [];
let endpoint = '/api/generate';
let reply;
const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    return;
  }
  if (req.method !== 'POST' || req.url !== endpoint || !reply) {
    errors.push(req.method + ' ' + req.url);
    res.writeHead(404).end();
    return;
  }
  const respond = reply;
  reply = undefined;
  let body = '';
  req.setEncoding('utf8');
  req.on('data', (part) => (body += part));
  req.on('end', () => {
    calls.push(body);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    respond(res);
  });
});

const chrome = existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || (process.env.CI ? undefined : chrome),
});
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => {
    const url = route.request().url();
    if (new URL(url).origin === origin) return route.continue();
    errors.push('External request: ' + url);
    return route.abort();
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => (window.copiedCode = text) },
    });
  });
  await page.goto(origin + '/#/ai');
  await page.addScriptTag({
    path: createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
  });
  async function auditPanel() {
    const problems = await page.evaluate(async () => {
      const report = await window.axe.run(document.querySelector('.lib-ai-result'), {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
      });
      return report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
    });
    assert.deepEqual(problems, []);
  }
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true });
  const input = page.getByLabel('描述需求', { exact: true });
  const preview = page.locator('.lib-ai-preview');
  const code = preview.locator('pre[aria-label="生成的代码"]');
  const passed = page.getByText('类型检查通过');
  const generate = preview.getByRole('button', { name: /^(生成代码|重新生成)$/ });
  await page.getByText('demo-model', { exact: true }).waitFor();
  await auditPanel();
  await button('按列排序和筛选').click();
  await button(task).click();
  assert.deepEqual(calls, []);
  assert.deepEqual(errors, []);

  // The browser must render the first delta before it receives the completion frame.
  let stream;
  reply = (res) => {
    stream = res;
    res.write(line({ delta: prefix }));
  };
  await button('生成代码').click();
  await code.filter({ hasText: prefix.trim() }).waitFor();
  assert.deepEqual(
    calls.map((body) => JSON.parse(body)),
    [{ component: 'Select', task }],
  );
  stream.end(
    line({ delta: snippet }) + line({ done: true, code: prefix + snippet, diagnostics: [] }),
  );
  await passed.waitFor();
  await auditPanel();
  assert.equal(await code.textContent(), prefix + snippet);
  await button('提示词', preview).click();
  assert.ok((await preview.getByLabel('提示词预览').textContent()).includes(task));
  await button('TSX', preview).click();
  await button('复制代码', preview).click();
  await page.waitForFunction(() => !!window.copiedCode);
  assert.equal(await page.evaluate(() => window.copiedCode), prefix + snippet);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 810 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, width + 'px: page overflow ' + overflow + 'px');
  }

  await input.fill('Select');
  await code.waitFor({ state: 'hidden' });
  await passed.waitFor({ state: 'hidden' });
  const diagnostic = '第 2 行缺少 options 属性';
  reply = (res) => {
    const bad = prefix + 'export default () => <Select />;';
    res.end(line({ delta: bad }) + line({ done: true, code: bad, diagnostics: [diagnostic] }));
  };
  await generate.click();
  await page.getByText(diagnostic).waitFor();
  assert.equal(await passed.count(), 0);

  reply = (res) => {
    stream = res;
    res.write(line({ delta: '// 正在生成部门选择器' }));
  };
  await generate.click();
  await code.filter({ hasText: '正在生成部门选择器' }).waitFor();
  await Promise.all([
    once(stream, 'close', { signal: AbortSignal.timeout(5000) }),
    button('停止生成').click(),
  ]);
  await generate.waitFor();
  const error = '模型暂时繁忙，请稍后再试';
  reply = json({ error }, 429);
  await generate.click();
  await page.getByText(error).waitFor();
  assert.equal(calls.length, 4);

  endpoint = '/api/recommend';
  const picker = page.locator('.lib-ai-picker');
  const api = (name) => picker.locator('a[href="#/api/' + name + '"]');
  const recommend = button('让模型选组件', picker);
  const picks = [
    { name: 'Cascader', reason: '按层级依次选择部门' },
    { name: 'TreeSelect', reason: '在树中定位目标部门' },
  ];
  await input.fill('部门');
  await api('Select').waitFor();
  reply = json({ picks });
  await recommend.click();
  await api('Cascader').waitFor();
  assert.deepEqual(JSON.parse(calls.at(-1)), { task: '部门' });
  await picker.getByText(picks[0].reason).waitFor();
  await button('切换明暗主题').click();
  await auditPanel();
  await button('TreeSelect', picker).click();
  await api('TreeSelect').waitFor();
  await picker.getByText(picks[1].reason).waitFor();
  await input.fill(task);
  await api('Select').waitFor();
  await picker.getByText(picks[1].reason).waitFor({ state: 'hidden' });
  assert.equal(calls.length, 5);
  reply = json({ error }, 429);
  await recommend.click();
  await picker.getByText(error).waitFor();
  assert.ok(await api('Select').isVisible());
  reply = json({ picks: [{ name: 'NonexistentPicker', reason: '虚构的推荐' }] });
  await recommend.click();
  await picker.getByText('模型没有找到合适的组件', { exact: false }).waitFor();
  assert.ok(await api('Select').isVisible());
  assert.equal(calls.length, 7);
  assert.deepEqual(errors, []);
  console.log(
    '模型接入检查通过，覆盖组件推荐、按需请求、流式展示、复制、窄屏、类型诊断、停止与错误恢复。',
  );
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
}
