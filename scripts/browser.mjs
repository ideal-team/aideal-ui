import { checkMeasuredRows } from './check-virtual-layout.mjs';
import { requireContrast } from './contrast.mjs';
import { chromium } from 'playwright-core';
import { readFileSync, existsSync } from 'node:fs';
import { lessons, siteURL as url, mountSite, openLesson } from './test-site.mjs';
import assert from 'node:assert/strict';
const chrome = existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || (process.env.CI ? undefined : chrome),
});
const api = JSON.parse(readFileSync('docs-dist/components.json', 'utf8')).exports.filter(
  (e) => e.kind === 'component',
);
const mapping = JSON.parse(readFileSync('site/handbook/components-map.json', 'utf8'));
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(e.message));
  await mountSite(page, errors);
  await page.goto(url);
  const btn = (name) => page.getByRole('button', { name, exact: true });
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const widthOk = async (label) => {
    const delta = await page.evaluate(() => document.body.scrollWidth - innerWidth);
    if (delta > 1) errors.push(label + ' +' + delta + 'px');
  };
  for (const width of [1280, 940, 390, 320]) {
    await page.setViewportSize({ width, height: 810 });
    await tab('订单列表').waitFor();
    await widthOk('home ' + width);
  }
  await page.setViewportSize({ width: 1280, height: 840 });
  await btn('绿色').click();
  assert.equal(await btn('绿色').getAttribute('aria-pressed'), 'true');
  await page.getByRole('switch', { name: '启用交互' }).click();
  assert.ok(await btn('切换配色').isDisabled());
  await btn('重置').click();
  await btn('金额').click();
  await btn('金额').click();
  await page.getByRole('searchbox').fill('青山');
  await btn('发货 #1048').click();
  await page.getByText('订单 #1048 已发货').waitFor();
  await tab('新建订单').click();
  await btn('创建订单').click();
  await page.getByRole('alert').waitFor();
  await page.getByLabel('客户名称').fill('测试工作室');
  await btn('增加').click();
  await btn('创建订单').click();
  await page.getByText('已创建订单 #1049').waitFor();
  await page.getByRole('cell', { name: '测试工作室' }).waitFor();
  await tab('智能问答').click();
  await btn('还有哪些订单待发货？').click();
  await btn('发送').waitFor();
  const reply = await page.locator('.ad-messages').innerText();
  assert(reply.includes('测试工作室') && !reply.includes('青山工作室'));
  await page.getByLabel('输入订单问题').fill('测试工作室');
  await btn('发送').click();
  await btn('停止生成').click();
  await page.getByText('已停止', { exact: false }).waitFor();
  await btn('重置示例').click();
  await page.getByText('示例已重置').waitFor();
  await btn('搜索').click();
  await page.getByLabel('搜索关键词').fill('Modal');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Modal', exact: true }).waitFor();
  await btn('查看订单').click();
  await btn('退款').click();
  await page.getByRole('dialog', { name: '确认退款' }).waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.textContent === '退款');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.textContent === '查看订单');
  await page.goto(url + '#/api/Button');
  await btn('保存订单').click();
  assert.ok(await btn('保存订单').isDisabled());
  await page.getByText('订单已保存', { exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 800 });
  const example = page.getByRole('region', { name: '示例代码' });
  await btn('复制代码').focus();
  await page.keyboard.press('Tab');
  assert(
    await example.evaluate(
      (el) => document.activeElement === el && el.scrollWidth > el.clientWidth,
    ),
  );
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.lib-code pre').scrollLeft > 0);
  // Old bookmarks must resolve to the canonical three-digit URL and the current title.
  await page.goto(url + '#/read/04');
  await page.waitForFunction(
    (title) =>
      location.hash === '#/read/004' &&
      document.activeElement?.matches('.hand-article > h1') &&
      document.title === title + ' · AiDeal UI',
    lessons[3].t,
  );
  assert.equal(await page.getByRole('main').count(), 1);
  const scrollable = page
    .locator('.lib-prose pre[tabindex="0"][aria-label="横向滚动查看代码"]')
    .first();
  await scrollable.waitFor();
  await scrollable.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.activeElement.scrollLeft > 0);
  // Test the frames between the endpoints, with motion enabled.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url + '#/api/Button');
  await btn('保存订单').waitFor();
  for (const mode of ['dark', 'light']) {
    const frames = await page.evaluate(async (mode) => {
      const toggle = document.querySelector('button[aria-label="切换明暗主题"]');
      const node = document.querySelector('.lib-live .ai-btn');
      toggle.click();
      const pairs = [];
      const start = performance.now();
      do {
        await new Promise((done) => requestAnimationFrame(done));
        const css = getComputedStyle(node);
        pairs.push([css.color, css.backgroundColor]);
      } while (performance.now() - start < 220 && pairs.length < 100);
      if (!document.querySelector('.lib-site[data-ai-mode="' + mode + '"]'))
        throw Error('Theme did not change');
      return pairs;
    }, mode);
    for (const [fg, bg] of frames) requireContrast('Button ' + mode + ' transition', fg, bg);
  }
  await page.goto(url + '#/api/Watermark');
  const verifyOrder = btn('核对订单');
  await verifyOrder.waitFor();
  assert(await verifyOrder.evaluate((el) => !el.closest('.ai-watermark')));
  await verifyOrder.click();
  assert(await btn('已核对').isDisabled());
  await page.goto(url + '#/api/Listy');
  await btn('定位凭证 8501').click();
  const receipts = page.getByRole('list', { name: '签收凭证' });
  await receipts.getByText('R-8501', { exact: false }).waitFor();
  assert((await receipts.getByRole('listitem').count()) < 16);
  await page.waitForFunction(() => {
    const h = document.querySelector('.lib-live .ai-listy-title'),
      item = [...document.querySelectorAll('.lib-live .ai-listy-item')].find((el) =>
        el.textContent.includes('R-8501'),
      );
    return (
      h?.textContent.includes('东莞') &&
      item &&
      Math.abs(h.getBoundingClientRect().bottom - item.getBoundingClientRect().top) < 1
    );
  });
  await btn('返回开头').click();
  await receipts.getByText('广州 · 5000 笔').waitFor();
  await page.goto(url + '#/api/Tour');
  const launchTour = btn('开始引导');
  const guide = page.locator('dialog.ai-tour[open]');
  await launchTour.click();
  await guide.getByRole('heading', { name: '核对附件' }).waitFor();
  await page.waitForFunction(() => {
    const card = document.querySelector('.ai-tour-card')?.getBoundingClientRect();
    const ring = document.querySelector('.ai-tour-ring:not([hidden])')?.getBoundingClientRect();
    return (
      card &&
      ring &&
      card.left >= 0 &&
      card.right <= innerWidth &&
      card.top >= 0 &&
      card.bottom <= innerHeight &&
      (card.top >= ring.bottom || card.bottom <= ring.top)
    );
  });
  await page.keyboard.press('ArrowRight');
  await guide.getByRole('heading', { name: '确认归档' }).waitFor();
  await btn('上一步').click();
  await guide.getByRole('heading', { name: '核对附件' }).waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.textContent === '开始引导');
  await launchTour.click();
  await btn('下一步').click();
  await btn('下一步').click();
  await guide.locator('.ai-tour-ring[hidden]').waitFor({ state: 'attached' });
  await btn('完成').click();
  await page.getByText('引导已完成', { exact: true }).waitFor();

  await checkMeasuredRows(page);
  for (const item of api) {
    await page.goto(url + '#/api/' + item.name);
    await page
      .locator('.lib-article>h1')
      .getByText(item.name, { exact: true })
      .or(page.locator('.lib-article>h1').filter({ hasText: new RegExp('^' + item.name + '$') }))
      .first()
      .waitFor();
    if (item.name === 'Notification') {
      await page.getByText('回执已归档', { exact: true }).waitFor();
      await page.locator('.lib-live button').first().click();
      await btn('再次提醒').click();
      await page.getByText('回执已归档', { exact: true }).waitFor();
    }
    const id = String(mapping[item.name][0]).padStart(3, '0');
    const target = '#/read/' + id;
    assert.equal(await page.locator('.api-tools a').getAttribute('href'), target, item.name);
    assert.equal(new URL(item.article).hash, target, item.name);
    await widthOk(item.name);
    assert.equal(await page.locator('.lib-live').count(), 1, item.name);
    assert.equal(await btn('重新加载示例').count(), 0, item.name);
  }
  for (const lesson of lessons) {
    await openLesson(page, lesson);
    await widthOk(lesson.id);
  }
  console.log(
    'Verified workbench, search, modal focus,',
    api.length,
    'component pages and',
    lessons.length,
    'lessons',
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
