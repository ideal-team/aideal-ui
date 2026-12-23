const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('fs'),
  path = require('path');
const meta = require('../site/handbook/lessons.json');
const root = process.argv[2];
const live = new URL(root).origin === 'https://ui.wliang.bond';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const pg = await browser.newPage({
      viewport: { width: 1380, height: 935 },
      reducedMotion: 'reduce',
      locale: 'zh-CN',
    });
    const errors = [];
    pg.on('pageerror', (e) => errors.push(e.message));
    pg.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
    });
    await pg.route('**/*', (r) => {
      const x = r.request(),
        u = new URL(x.url());
      if (
        x.method() !== 'GET' ||
        u.origin !== new URL(root).origin ||
        u.pathname.startsWith('/api/')
      ) {
        errors.push('blocked ' + u.pathname);
        return r.abort();
      }
      return r.continue();
    });
    const go = (route) =>
      pg.goto(root + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const seen = (s) => pg.locator(s).first().waitFor();
    const click = (s) => pg.locator(s).first().click();
    const checkSize = async (t) => {
      const v = await pg.evaluate(() => [
        document.body.scrollWidth,
        document.documentElement.scrollWidth,
        innerWidth,
      ]);
      assert.ok(Math.max(...v) === v[2], t + ' ' + v);
    };
    const read = async (n) => {
      const c = meta[n - 1];
      await pg.waitForFunction(
        (t) =>
          document.querySelector('.hand-article h1')?.textContent === t &&
          document.querySelector('.lib-prose h2') &&
          document.querySelector('.lib-prose pre'),
        c.t,
      );
      await checkSize(c.id);
    };
    pg.setDefaultTimeout(16000);
    await go('');
    await seen('.lib-hero');
    await click('.lib-actions [href="#/read"]');
    await seen('.overview');
    assert.equal(await pg.locator('.outline-unit').count(), 12);
    assert.equal(await pg.locator('.outline-unit>a').count(), 126);
    await pg.getByLabel('搜索课程').fill('034');
    assert.equal(await pg.locator('.outline-unit>a').count(), 1);
    await pg.getByLabel('搜索课程').fill('');
    await click('.outline-lead a.lib-cta');
    await read(1);
    for (const sel of ['.original', '.fixed']) await click(sel + ' button');
    assert.deepEqual(await pg.locator('.experiment output').allTextContents(), ['1 次', '0 次']);
    await click('.exp-caption button');
    assert.deepEqual(await pg.locator('.experiment output').allTextContents(), ['0 次', '0 次']);
    await click('.action-check');
    await click('.read-tools button');
    await pg.reload({ waitUntil: 'domcontentloaded', timeout: 70000 });
    await read(1);
    assert.equal(await pg.locator('.action-check').getAttribute('aria-pressed'), 'true');
    assert.equal(
      await pg.locator('.lib-prose').evaluate((n) => getComputedStyle(n).fontSize),
      '19px',
    );
    await pg.getByLabel('筛选课程').fill('VirtualList');
    await click('.hand-nav a[href="#/read/064"]');
    await read(64);
    await click('.hand-outline nav button:nth-child(2)');
    assert.ok(await pg.evaluate(() => scrollY > 0));
    await click('.lib-find');
    await pg.getByLabel('搜索关键词').fill('126');
    await pg.getByLabel('搜索关键词').press('Enter');
    await read(126);
    await click('.lib-utils [aria-label="切换明暗主题"]');
    await click('.lib-header a[href="#/api/Button"]');
    await seen('.lib-live');
    await click('.api-tools a');
    await read(34);
    assert.equal(await pg.locator('.lib-site').getAttribute('data-ai-mode'), 'dark');
    await click('.lib-utils [aria-label="切换明暗主题"]');
    await click('.hand-api a');
    await seen('.lib-live');
    assert.ok(pg.url().endsWith('#/api/Button'));
    console.log('目录、实验、搜索、进度、字号、明暗主题、组件与课程往返通过');
    await go('#/ai');
    await seen('.lib-ai');
    assert.equal(await pg.locator('meta[name="aideal-model"]').count(), live ? 1 : 0);
    await click('.lib-ai a[href="#/read/101"]');
    await read(101);
    await go('v2/#034');
    await read(34);
    assert.equal(pg.url(), root + '#/read/034');
    await go('#/read/01');
    await read(1);
    await pg.setViewportSize({ width: 390, height: 844 });
    for (let n = 1; n <= 126; n++) {
      if (n > 1) await click('.lesson-pages a:last-child');
      await read(n);
      const result = await pg.evaluate(() => {
        const p = document.querySelector('.lib-prose');
        return [
          p.textContent.length,
          p.querySelectorAll('h2').length,
          document.querySelectorAll('.hand-outline nav button').length,
          [...document.querySelectorAll('a')]
            .map((x) => x.getAttribute('href'))
            .filter((h) => /v2\/|ideal-team|^\.{0,2}\/[^:]*\.md$/.test(h)),
          /第一版|第二版|拼凑|回看第一|教学时间线|下载本课源码|上一篇|下一篇/.test(
            document.body.innerText,
          ),
        ];
      });
      assert.ok(
        result[0] > 300 && result[1] === result[2] && result[3].length === 0 && !result[4],
        n + ' ' + JSON.stringify(result),
      );
      if (n % 42 === 0) console.log('手机逐课检查', n, '/ 126');
    }
    await click('.lesson-pages a:last-child');
    await seen('.overview');
    await checkSize('overview');
    await go('orders.html');
    await pg.getByLabel('选择 A17').check();
    await pg.getByRole('button', { name: '下一页' }).click();
    await pg.getByLabel('选择 B04').check();
    await pg.getByText('¥210.00', { exact: true }).waitFor();
    await checkSize('orders');
    await click('a[href$="read/123"]');
    await read(123);
    await go('assistant.html');
    await pg.getByLabel('按组件名或用途查证').fill('Modal');
    await pg.getByRole('button', { name: /Modal.*纠错/ }).click();
    await pg.locator('article [role=status]').filter({ hasText: '显隐使用 open' }).waitFor();
    await checkSize('assistant');
    await click('a[href$="read/120"]');
    await read(120);
    await go('preview.html');
    await pg.getByLabel('订单备注').fill('发票');
    for (const x of ['切换主题', '中 / EN', 'LTR / RTL', 'Preview'])
      await pg.getByRole('button', { name: x, exact: true }).click();
    await pg.getByText(/提交 0 次/).waitFor();
    await pg.getByRole('button', { name: 'Confirm', exact: true }).click();
    await pg.getByText(/提交 1 次/).waitFor();
    await checkSize('preview');
    await click('a[href$="read/019"]');
    await read(19);
    assert.deepEqual(errors, []);
    console.log('订单工作台、助手查证、主题切换与课次返回通过。未调用付费接口。');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
