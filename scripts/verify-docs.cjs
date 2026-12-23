'use strict';
// node scripts/verify-docs.cjs http://127.0.0.1:4180/
const { chromium } = require('playwright-core');
const mapping = require('../site/handbook/components-map.json');
const root = new URL(process.argv[2]);
if (!/^https?:$/.test(root.protocol) || root.username || root.password)
  throw Error('请输入站点根 URL');
root.hash = '';
const names = Object.keys(mapping);
if (names.length !== 106 || names.some((n) => !Number.isInteger(mapping[n][0])))
  throw Error('组件课次索引错误');
const failures = [];
const checked = [];
let current = '启动';
function fail(message) {
  const item = current + '  ' + String(message).slice(0, 500);
  failures.push(item);
  console.error('FAIL', item);
}
function check(value, message) {
  if (!value) throw Error(message);
}
const api = (name) => '#/api/' + name;
const lesson = (name) => '#/read/' + String(mapping[name][0]).padStart(3, '0');
const h1 = '.lib-article > h1';
const live = '.lib-article .lib-live';
const frame = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
      ),
  );
async function waitComponent(page, name) {
  await page.waitForFunction(
    ({ hash, name, h1 }) =>
      location.hash === hash && document.querySelector(h1)?.textContent.trim() === name,
    { hash: api(name), name, h1 },
    { timeout: 3500 },
  );
  await frame(page);
}

async function visit(page, name) {
  const hash = api(name);
  const mobile = page.locator('select.lib-mobile').first();
  const nav = page.locator('.lib-nav a[href="' + hash + '"]').first();
  if (
    (await mobile.isVisible()) &&
    (await mobile.locator('option[value="' + hash + '"]').count())
  ) {
    await mobile.selectOption({ value: hash });
  } else if (await nav.isVisible()) {
    await nav.click();
  } else {
    await page.goto(new URL(hash, root).href, { waitUntil: 'domcontentloaded', timeout: 70000 });
  }
  await waitComponent(page, name);
}

async function inspect(page, name, width) {
  return page.evaluate(
    ({ name, width, h1, live, apiHash, chapter }) => {
      const issues = [];
      const articles = document.querySelectorAll('.lib-article');
      const article = articles[0];
      if (articles.length !== 1 || !article) return ['正文容器数量 ' + articles.length];
      const headings = document.querySelectorAll(h1);
      if (
        location.hash !== apiHash ||
        headings.length !== 1 ||
        headings[0]?.innerText.trim() !== name
      )
        issues.push('组件路由与标题不符 ' + location.hash + ' / ' + headings[0]?.innerText);
      const demos = document.querySelectorAll(live);
      const demo = demos[0];
      if (
        demos.length !== 1 ||
        !demo ||
        !demo.getClientRects().length ||
        demo.clientHeight < 8 ||
        /重新加载示例|示例加载失败/.test(demo.innerText) ||
        !(
          demo.children.length > 1 ||
          demo.innerText.replace(/交互示例|在线示例|效果预览|组件示例|示例演示/g, '').trim() ||
          demo.querySelector('button, input, textarea, select, img, svg, [role]')
        )
      )
        issues.push('预览内容缺失或组件渲染失败');
      const course = [...article.querySelectorAll('a[href^="#/read/"]')].filter(
        (a) => !a.closest('.lib-live'),
      );
      if (
        course.length !== 1 ||
        course[0]?.getAttribute('href') !== chapter ||
        !course[0]?.getClientRects().length
      )
        issues.push(
          '预期唯一实现课 ' +
            chapter +
            '，实际 ' +
            JSON.stringify(course.map((a) => a.getAttribute('href'))),
        );
      const w = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
      if (innerWidth !== width || w > innerWidth + 2)
        issues.push('页面宽度 ' + w + '，视口 ' + innerWidth);
      const body = document.body.innerText;
      const stale = body.match(
        /第\s*[一二12]\s*版|[旧新]版[文专课]|回看第一|阅读配套专栏|旧版|旧文|浏览第二|拼凑|89\s*篇|第\s*\d{1,3}\s*篇|\/v2\/|AiDeal-UI-Kit|lesson-\d{3}|教学时间线|模拟的课程作者日期|离线阅读器/,
      );
      if (stale) issues.push('发现遗留文案 ' + stale[0]);
      for (const a of document.querySelectorAll('a[href]')) {
        const raw = a.getAttribute('href');
        if (
          /(?:^|\/)v[12](?:\/|#|$)|(?:^|\/)column\/[^\s]*\.md|github\.com\/ideal-team\/aideal-ui|^#\/read\/(?!\d{3}(?:$|[?#/]))|^\/history(?:$|[?#])|example\.org\/orders/.test(
            raw,
          )
        ) {
          issues.push('无效或旧入口 ' + raw.slice(0, 120));
          break;
        }
      }
      return issues;
    },
    { name, width, h1, live, apiHash: api(name), chapter: lesson(name) },
  );
}

async function courseHop(page, name) {
  const selector = '.lib-article a[href="' + lesson(name) + '"]:not(.lib-live a)';
  await page.locator(selector).click();
  await page.waitForFunction(
    ({ hash, n }) =>
      location.hash === hash &&
      [...document.querySelectorAll('main h1')].some(
        (e) => e.innerText.trim() && e.innerText.trim() !== n,
      ),
    { hash: lesson(name), n: name },
    { timeout: 10000 },
  );
  await page.goBack({ waitUntil: 'domcontentloaded', timeout: 12000 });
  await waitComponent(page, name);
  console.log(current, '课程跳转及返回通过');
}

async function sample(page, name) {
  const example = page.locator(live);
  const links = example.locator('a[href]:visible');
  const count = await links.count();
  if (name === 'Menu' && (await example.locator('button[aria-expanded]:visible').count())) {
    const button = example.locator('button[aria-expanded]:visible').first();
    const initial = await button.getAttribute('aria-expanded');
    await button.click();
    await frame(page);
    check((await button.getAttribute('aria-expanded')) !== initial, '菜单展开状态未变');
    await button.click();
    await frame(page);
  }
  if (!count) {
    if (name === 'Card' || name === 'Menu') {
      const history = example
        .getByRole('button', { name: /查看历史|历史订单|订单历史|查看明细|展开历史|查看记录/ })
        .first();
      if (await history.isVisible()) await history.click();
      await waitComponent(page, name);
      console.log(current, '示例在组件页内显示');
      return;
    }
    throw Error('缺少可访问的示例链接');
  }
  const index = name === 'Anchor' ? count - 1 : 0;
  const link = links.nth(index);
  const dest = new URL(await link.getAttribute('href'), page.url());
  if (dest.origin !== root.origin || (await link.getAttribute('target')) === '_blank') {
    console.log(current, '仅核对示例链接，不访问外站或新窗口', dest.hostname);
    return;
  }
  const internal = dest.pathname === root.pathname && dest.hash && !dest.hash.startsWith('#/');
  if (!internal && !/^#\/(?:read\/\d{3}|api\/[A-Za-z0-9]+|ai|)$/.test(dest.hash)) {
    console.log(current, '仅核对路径', dest.pathname);
    return;
  }
  await link.click();
  await frame(page);
  if (internal) {
    await waitComponent(page, name);
    if (name === 'Anchor')
      await page.waitForFunction(
        (id) => {
          const el = document.getElementById(id);
          if (!el) return false;
          const rect = el.getBoundingClientRect();
          for (let node = el.parentElement; node; node = node.parentElement) {
            if (
              node.scrollHeight <= node.clientHeight + 2 ||
              !/auto|scroll/.test(getComputedStyle(node).overflowY)
            )
              continue;
            const box = node.getBoundingClientRect();
            return rect.top < box.bottom && rect.bottom > box.top;
          }
          return rect.top < innerHeight && rect.bottom > 0;
        },
        decodeURIComponent(dest.hash.slice(1)),
        { timeout: 3000 },
      );
  } else {
    await page.waitForFunction((hash) => location.hash === hash, dest.hash);
    await page.locator('main h1').first().waitFor({ timeout: 10000 });
  }
  console.log(current, '站内示例交互通过');
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 90000 });
  try {
    const context = await browser.newContext({
      viewport: { width: 1360, height: 910 },
      locale: 'zh-CN',
      acceptDownloads: false,
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    });
    await context.route('**/*', (route) => {
      const req = route.request(),
        u = new URL(req.url());
      const allowed =
        u.origin === root.origin &&
        req.method() === 'GET' &&
        !/(?:^|\/)(?:api|generate|recommend)(?:\/|$)/i.test(u.pathname);
      if (allowed) return route.continue();
      if (u.pathname !== '/favicon.ico')
        fail('已拦截站外或接口请求 ' + req.method() + ' ' + u.origin + u.pathname);
      return route.abort();
    });
    if (context.routeWebSocket) await context.routeWebSocket('**/*', (ws) => ws.close());
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    page.on('pageerror', (err) => fail('页面异常 ' + err.message));
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().endsWith('favicon.ico'))
        fail('HTTP ' + res.status() + ' ' + new URL(res.url()).pathname);
    });
    const start = await page.goto(new URL(api('Button'), root).href, {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    });
    check(start?.ok(), '首页 HTTP ' + start?.status());
    await page.locator(h1).first().waitFor({ timeout: 20000 });
    for (const viewport of [
      { width: 1360, height: 910 },
      { width: 390, height: 844 },
    ]) {
      const { width } = viewport;
      await page.setViewportSize(viewport);
      await frame(page);
      current = width + 'px 组件导航';
      const left = await page.evaluate(() => [
        ...new Set(
          [
            ...document.querySelectorAll(
              '.lib-nav a[href^="#/api/"],select.lib-mobile option[value^="#/api/"]',
            ),
          ].map((n) => (n.getAttribute('href') || n.value).split('/').pop()),
        ),
      ]);
      if (left.length !== names.length || names.some((n) => !left.includes(n)))
        fail(
          '目录有 ' + left.length + ' 项，缺 ' + names.filter((n) => !left.includes(n)).join(','),
        );
      for (const name of names) {
        current = width + 'px ' + name;
        try {
          await visit(page, name);
          const issues = await inspect(page, name, width);
          for (const message of issues) fail(message);
          if (!issues.length) {
            checked.push(current);
            if (['Button', 'Form', 'Table', 'VirtualList', 'Calendar'].includes(name))
              await courseHop(page, name);
            if (['Card', 'Menu', 'Link', 'Anchor'].includes(name)) await sample(page, name);
          }
        } catch (err) {
          fail(err.message + ' @ ' + page.url().slice(0, 150));
        }
      }
      console.log(width + 'px 已遍历 ' + names.length + ' 项，累计失败 ' + failures.length);
    }
  } finally {
    await browser.close();
  }
  console.log('通过页面检查 ' + checked.length + '/212，错误 ' + failures.length);
  if (failures.length) process.exitCode = 1;
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
