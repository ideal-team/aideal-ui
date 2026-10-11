import { reviewContrast } from './review-contrast.mjs';
import { requireContrast } from './contrast.mjs';
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const chrome = existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined;
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const url = pathToFileURL('docs-dist/index.html').href;
const components = JSON.parse(readFileSync('docs-dist/components.json', 'utf8')).exports.filter(
  (item) => item.kind === 'component',
);
const articles = readdirSync('column')
  .filter((file) => file.endsWith('.md'))
  .sort();
if (!articles.length || !components.some(({ name }) => name === 'Modal')) {
  throw new Error('Missing articles or component catalog. Build the site before auditing.');
}
const widths = [1280, 390];
const themes = ['light', 'dark'];
const checks = [];
const results = [];
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || (process.env.CI ? undefined : chrome),
});

// Wait for ResizeObserver updates and React commits on each mounted virtual surface.
async function waitForVirtualLayout(page) {
  return page.evaluate(async () => {
    const lists = Array.from(document.querySelectorAll('.ai-virtual'));
    if (!lists.length) return;
    await document.fonts.ready;
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    let previous = '',
      same = 0;
    for (let i = 0; i < 120; i++) {
      await frame();
      const sample = JSON.stringify(
        lists.map((list) => {
          if (!list.isConnected) throw Error('Virtual list unmounted during measurement');
          const rows = Array.from(
            list.querySelectorAll(':scope > [role="presentation"] > [aria-posinset]'),
          );
          return [
            list.scrollTop,
            list.scrollHeight,
            list.clientWidth,
            ...rows.map((row) => {
              const rect = row.getBoundingClientRect();
              return [row.getAttribute('aria-posinset'), rect.top, rect.height];
            }),
          ];
        }),
      );
      same = sample === previous ? same + 1 : 0;
      if (same >= 3) return;
      previous = sample;
    }
    throw Error('Virtual list geometry did not stabilize');
  });
}

async function audit(width, theme) {
  const page = await browser.newPage({
    viewport: { width, height: 840 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.abort());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const heading = page.locator('.lib-article > h1');
  let current = '首页';
  async function inspect() {
    await waitForVirtualLayout(page);
    const scanHandle = await page.evaluateHandle(async () => {
      const scan = await window.axe.run(document, {
        elementRef: true,
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
        resultTypes: ['violations', 'incomplete'],
      });
      const summarize = ({ id, impact, helpUrl, nodes }) => ({
        id,
        impact,
        helpUrl,
        nodes: nodes.map(({ target, html, failureSummary }) => ({
          target,
          html: html.slice(0, 300),
          reason: failureSummary,
        })),
      });
      return {
        nodes: scan.incomplete
          .filter((group) => group.id === 'color-contrast')
          .flatMap((group) => group.nodes.map(({ element, target }) => ({ element, target }))),
        report: {
          axeVersion: scan.testEngine.version,
          violations: scan.violations.map(summarize),
          incomplete: scan.incomplete.map(summarize),
          overflow: document.documentElement.scrollWidth - innerWidth,
        },
      };
    });
    let result;
    const nodes = await scanHandle.getProperty('nodes');
    try {
      result = await scanHandle.evaluate(({ report }) => report);
      await reviewContrast(page, result.incomplete, nodes);
    } finally {
      await nodes.dispose();
      await scanHandle.dispose();
    }
    results.push({
      width,
      theme,
      label: current,
      route: page.url().slice(url.length) || '#/',
      ...result,
      errors: errors.splice(0),
    });
  }
  try {
    await page.goto(url);
    await tab('订单列表').waitFor();
    if (theme === 'dark') await button('切换明暗主题').click();
    await page.locator('.lib-site[data-ai-mode="' + theme + '"]').waitFor();
    await page.addScriptTag({ path: axe });
    for (const tone of ['绿色', '紫色', '橙色', '蓝色']) {
      await button(tone).click();
      await page.locator('.lib-tones [aria-label="' + tone + '"][aria-pressed="true"]').waitFor();
      const [fg, bg] = await button('切换配色').evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.color, style.backgroundColor];
      });
      const ratio = requireContrast(theme + ' ' + tone, fg, bg);
      checks.push({ theme, width, tone, fg, bg, ratio });
    }
    await inspect();
    for (const name of ['新建订单', '智能问答']) {
      current = name;
      await tab(name).click();
      await inspect();
      if (name === '新建订单') {
        current = '新建订单 · 空提交';
        await button('创建订单').click();
        await page.getByRole('alert').waitFor();
        await inspect();
      }
    }
    for (const { name } of components) {
      current = name;
      await page.goto(url + '#/api/' + name);
      await heading.filter({ hasText: new RegExp('^' + name + '$') }).waitFor();
      await inspect();
      if (name === 'Modal') {
        current = 'Modal · 确认退款';
        await button('查看订单').click();
        await button('退款').click();
        await page.getByRole('dialog', { name: '确认退款' }).waitFor();
        await inspect();
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.activeElement?.textContent === '退款');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.activeElement?.textContent === '查看订单');
      }
    }
    for (const file of articles) {
      current = file;
      const id = file.split('-')[0];
      await page.goto(url + '#/read/' + id);
      await heading.filter({ hasText: new RegExp('^' + id + ' ·') }).waitFor();
      await inspect();
    }
  } catch (error) {
    errors.push(error.message);
  } finally {
    if (errors.length)
      results.push({ width, label: current, violations: [], incomplete: [], errors });
    await page.close();
  }
}
try {
  for (const theme of themes) await Promise.all(widths.map((width) => audit(width, theme)));
} finally {
  await browser.close();
}

results.sort((a, b) => b.width - a.width || a.label.localeCompare(b.label, 'zh-CN'));
const failed = results.filter((r) => r.violations.length || r.errors.length || r.overflow > 1);
const count = (key) => results.reduce((total, r) => total + r[key].length, 0);
const flagged = results.flatMap((r) => r.incomplete.flatMap((i) => i.nodes));
const unreviewed = flagged.filter((n) => n.review?.passed === undefined);
const contrastFailures = flagged.filter((n) => n.review?.passed === false);
const summary = {
  reviewed: flagged.length - unreviewed.length,
  unreviewed: unreviewed.length,
  contrastFailures: contrastFailures.length,
  widths,
  themes,
  toneChecks: checks.length,
  components: components.length,
  articles: articles.length,
  states: results.length,
  failed: failed.length,
  violations: count('violations'),
  incomplete: count('incomplete'),
};
mkdirSync('.generated', { recursive: true });
writeFileSync(
  '.generated/axe.json',
  JSON.stringify({ summary, checks, results }, null, 2) + '\n',
);
for (const r of failed) {
  const messages = r.violations.map(({ id, nodes }) => id + ' (' + nodes.length + ')');
  if (r.overflow > 1) messages.push('horizontal overflow +' + r.overflow + 'px');
  console.error(r.theme, r.width, r.label, ...messages, ...r.errors);
}
console.log('Accessibility audit (.generated/axe.json)', summary);
for (const node of [...contrastFailures, ...unreviewed].slice(0, 10))
  console.error(node.target, node.review);
if (failed.length || unreviewed.length || contrastFailures.length) process.exitCode = 1;
