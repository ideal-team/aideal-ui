import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  siteURL as url,
  mountSite,
  openComponentChecks,
  openLesson,
  lessons,
} from './test-site.mjs';
import { chromium } from 'playwright-core';

const catalog = JSON.parse(readFileSync('docs-dist/components.json', 'utf8'));
const components = catalog.exports.filter((item) => item.kind === 'component');
const examples = [
  ['只能从现有部门中选一个', 'Select', 'options'],
  ['允许自由输入新邮箱', 'AutoComplete', 'options'],
  ['按列排序和筛选', 'Table', 'columns'],
];

const chrome = existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || (process.env.CI ? undefined : chrome),
});
try {
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', (error) => errors.push(error.message));
  await mountSite(page, errors);
  // Capture the payload at the browser boundary without touching the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.lastPrompt = text;
        },
      },
    });
  });
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true });
  const heading = (name) => page.getByRole('heading', { name, level: 1, exact: true });
  async function checkPrompt(scope, name, propName, query) {
    const item = components.find((component) => component.name === name);
    const prop = item.props.flat().find((p) => p.name === propName);
    assert.ok(prop, name + '.' + propName);
    await page.evaluate(() => {
      window.lastPrompt = null;
    });
    await button('复制给 AI', scope).click();
    await page.waitForFunction(() => typeof window.lastPrompt === 'string');
    const prompt = await page.evaluate(() => window.lastPrompt);
    const required = [
      'aideal-ui@' + catalog.version,
      'React 19',
      name + ' · ' + item.description,
      prop.name + ': ' + prop.type,
      item.example.trim(),
      '验收要求',
      'TypeScript 类型检查',
    ];
    if (query) {
      required.push(query);
      assert.equal(await scope.getByLabel('提示词预览').textContent(), prompt);
    }
    for (const text of required) {
      assert.ok(text && prompt.includes(text), name + ' prompt missing ' + text);
    }
    if (name === 'Select') {
      const groups = prompt.split(/\n重载 \d+\n/).slice(1);
      assert.equal(groups.length, item.props.length);
      for (const [i, fields] of item.props.entries()) {
        const value = fields.find((p) => p.name === 'value');
        assert.ok(groups[i].includes('value?: ' + value.type), 'Select.value variant ' + i);
      }
    }
    return prompt;
  }

  await page.goto(url);
  const nav = page.locator('.lib-header').getByRole('link', { name: 'AI 接入', exact: true });
  assert.equal(await nav.getAttribute('href'), '#/ai');
  await nav.click();
  await heading('AI 接入').waitFor();
  const input = page.getByLabel('描述需求', { exact: true });
  const result = page.locator('.lib-ai-result');
  const links = result.locator('a[href^="#/api/"]');
  for (const [query, name, prop] of examples) {
    await button(query).click();
    assert.equal(await input.inputValue(), query);
    await result
      .locator('a[href="#/api/' + name + '"]')
      .first()
      .waitFor();
    assert.equal(await links.first().getAttribute('href'), '#/api/' + name);
    await checkPrompt(result, name, prop, query);
  }
  for (const [query, name] of [
    ['Input.TextArea', 'TextArea'],
    ['用 DatePicker.RangePicker 选日期', 'RangePicker'],
  ]) {
    await input.fill(query);
    await result
      .locator('a[href="#/api/' + name + '"]')
      .first()
      .waitFor();
    assert.equal(await links.first().getAttribute('href'), '#/api/' + name);
  }
  const comparison = '比较 Select 和 Dropdown';
  await input.fill(comparison);
  await button('Select', result).click();
  await button('Dropdown', result).click();
  assert.equal(await links.first().getAttribute('href'), '#/api/Dropdown');
  await checkPrompt(result, 'Dropdown', 'items', comparison);
  for (const query of ['', 'zzqxvunknown804z']) {
    await input.fill('Table');
    await links.first().waitFor();
    await input.fill(query);
    await links.first().waitFor({ state: 'hidden' });
    assert.equal(await links.count(), 0);
    assert.equal(await button('复制给 AI', result).count(), 0);
    assert.equal(await result.getByLabel('提示词预览').count(), 0);
  }
  const custom = '订单录入时只能选择现有部门，请保留编号 703';
  await input.fill(custom);
  const select = result.locator('a[href="#/api/Select"]').first();
  await select.waitFor();
  await checkPrompt(result, 'Select', 'options', custom);

  // The published catalog keeps package API signatures but replaces package-only
  // examples and article paths with the site demos and public lesson links.
  const signatures = (data) => data.exports.map(({ article, related, example, ...api }) => api);
  const pkg = JSON.parse(readFileSync('dist/components.json', 'utf8'));
  assert.equal(catalog.version, pkg.version);
  assert.deepEqual(signatures(catalog), signatures(pkg));
  const index = readFileSync('docs-dist/llms.txt', 'utf8');
  const full = readFileSync('docs-dist/llms-full.txt', 'utf8');
  assert.ok(full.startsWith(index));
  for (const item of components) {
    assert.ok(index.includes('#/api/' + item.name + ')'), item.name);
    assert.ok(full.includes('## ' + item.name + '\n'), item.name);
    assert.ok(full.includes(item.example.trim()), item.name);
    assert.equal(
      item.example,
      readFileSync('.generated/demos/api-' + item.name + '.tsx', 'utf8'),
    );
  }
  for (const filename of ['llms.txt', 'llms-full.txt', 'components.json']) {
    const link = page.locator('a[download="' + filename + '"]');
    await link.waitFor();
    const target = await link.evaluate((anchor) => anchor.href);
    assert.equal(target, new URL(filename, url).href);
    const bytes = await page.evaluate(async (href) => (await fetch(href)).text(), target);
    assert.equal(bytes, readFileSync('docs-dist/' + filename, 'utf8'));
  }
  const terminal = page.getByRole('region', { name: '终端' });
  assert.match(await terminal.innerText(), /curl -fsS .*components\.json -o components\.json/);
  assert.ok((await terminal.innerText()).includes('Select'));
  await button('复制代码', page.locator('.lib-code')).click();
  assert.equal(await page.evaluate(() => window.lastPrompt), await terminal.textContent());
  const mcp = page.locator('#ai-mcp');
  assert.equal(await mcp.locator('a[href="./assistant.html"]').count(), 1);
  assert.equal(await mcp.locator('a[href="#/read/101"]').count(), 1);

  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await button('切换明暗主题').click();
    await page.locator('.lib-site[data-ai-mode="' + mode + '"]').waitFor();
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 810 });
      await select.waitFor();
      const delta = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(delta <= 1, mode + ' ' + width + 'px: page overflow ' + delta + 'px');
    }
    await terminal.focus();
    assert.ok(
      await terminal.evaluate(
        (el) => el === document.activeElement && el.scrollWidth > el.clientWidth,
      ),
    );
    await terminal.press('ArrowRight');
    await page.waitForFunction((el) => el.scrollLeft > 0, await terminal.elementHandle());
    await terminal.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await page.setViewportSize({ width: 1280, height: 810 });
  }

  await select.click();
  await heading('Select').waitFor();
  const selectPrompt = await checkPrompt(page, 'Select', 'options');
  for (const item of components) {
    await page.goto(url + '#/api/' + item.name);
    await heading(item.name).waitFor();
    await button('复制给 AI').waitFor();
  }
  // A denied clipboard permission should still leave the entire prompt available.
  await page.goto(url + '#/api/Select');
  await heading('Select').waitFor();
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new DOMException('Clipboard access denied', 'NotAllowedError');
    };
  });
  await button('复制给 AI').click();
  const fallback = page.getByLabel('待复制内容', { exact: true });
  await fallback.waitFor();
  assert.equal(await fallback.inputValue(), selectPrompt);
  await page.keyboard.press('Escape');
  await fallback.waitFor({ state: 'hidden' });

  await page.goto(url + '#/ai');
  await mcp.locator('a[href="#/read/101"]').click();
  await page.waitForURL(url + '#/read/101');
  await openLesson(page, lessons[100]);
  await page
    .locator('.lib-prose pre code')
    .filter({ hasText: 'inputSchema' })
    .first()
    .waitFor({ state: 'attached' });
  // Keep the controlled Select regression case, including a valid falsy key.
  await openComponentChecks(page);
  const demo = page.locator('.lib-live');
  const output = demo.locator('output');
  await output.waitFor();
  assert.equal(await output.textContent(), '部门编号 未选择');
  await button('所属部门', demo).click();
  const filter = demo.getByRole('combobox', { name: '搜索所属部门' });
  await filter.fill('不存在的部门');
  await demo.getByText('暂无数据', { exact: true }).waitFor();
  assert.equal(await output.textContent(), '部门编号 未选择');
  await filter.fill('研发');
  await demo.getByRole('option', { name: '研发部', exact: true }).click();
  assert.equal(await output.textContent(), '部门编号 0');
  await button('清除', demo).click();
  assert.equal(await output.textContent(), '部门编号 未选择');
  assert.deepEqual(errors, []);
  console.log(
    'AI 接入离线检查通过，覆盖需求匹配、复制、下载、MCP、移动布局和 ' +
      components.length +
      ' 个组件页。',
  );
} finally {
  await browser.close();
}
