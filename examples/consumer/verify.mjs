import assert from 'node:assert/strict';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const modules = realpathSync('node_modules');
const library = join(modules, 'aideal-ui');
assert(!lstatSync(library).isSymbolicLink(), 'Expected a tarball installation, found a symlink');
assert.equal(realpathSync(library), library);
const pkg = json(join(library, 'package.json'));
assert.equal(pkg.name, 'aideal-ui');
const dependencies = json('package.json').dependencies;
const expectedReact = dependencies.react;
assert.match(expectedReact, /^19[.][0-9]+[.][0-9]+$/, 'Pin the exact React version for this run');
assert.equal(dependencies['react-dom'], expectedReact);
const spec = dependencies['aideal-ui'];
assert.match(spec, /^file:.*\.tgz$/, 'Install the packed .tgz with npm install');
const entries = {};
for (const key of ['aideal-ui', 'aideal-ui/style.css', 'aideal-ui/components.json']) {
  const file = realpathSync(fileURLToPath(import.meta.resolve(key)));
  assert(
    file.startsWith(join(library, 'dist') + sep),
    'Entry resolved outside this installed package',
  );
  entries[key] = file.slice(library.length + 1);
}
for (const name of ['react', 'react-dom']) {
  assert.equal(json(join(modules, name, 'package.json')).version, expectedReact);
}
const catalog = json(join(library, entries['aideal-ui/components.json']));
assert.equal(catalog.version, pkg.version);
for (const name of ['Select', 'Slider', 'Rate', 'Form', 'Modal', 'Table', 'ConfigProvider']) {
  assert(
    catalog.exports.some((entry) => entry.name === name),
    'Missing public metadata for ' + name,
  );
}
const lock = existsSync('package-lock.json')
  ? json('package-lock.json').packages['node_modules/aideal-ui']
  : null;
if (lock) {
  assert(!lock.link);
  assert.match(lock.resolved, /^file:.*\.tgz$/);
  assert.equal(lock.version, pkg.version);
}
mkdirSync('artifacts', { recursive: true });
const report = {
  name: pkg.name,
  version: pkg.version,
  integrity: lock?.integrity,
  react: expectedReact,
  entries,
  runs: [],
};
const server = await preview({
  configFile: false,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
let browser;
try {
  const address = server.httpServer.address();
  assert(address && typeof address === 'object');
  const origin = 'http://127.0.0.1:' + address.port;
  const localChrome = existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined;
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: process.env.CHROME_CHANNEL || localChrome },
  );
  report.browser = browser.version();
  for (const width of [1280, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 940 },
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    await page.route(/^https?:/, (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      errors.push('Unexpected external request ' + route.request().url());
      return route.abort();
    });

    const button = (name) => page.getByRole('button', { name, exact: true });
    const option = (name) => page.getByRole('option', { name, exact: true });
    const screenshot = (suffix) =>
      page.screenshot({
        path: 'artifacts/' + width + '-' + suffix + '.png',
        fullPage: true,
      });
    const submit = button('提交核对');
    const table = page.getByRole('table', { name: '今日订单' });
    const rows = table.locator('tbody tr');
    const form = page.getByRole('form', { name: '新增配送订单' });
    const modal = page.getByRole('dialog', { name: '核对配送' });
    const getFields = () =>
      form.evaluate((node) => {
        const data = new FormData(node);
        return {
          customer: data.get('customer'),
          stores: data.getAll('stores'),
          budget: data.getAll('budget'),
          rating: data.get('rating'),
        };
      });
    const themeColors = () =>
      submit.evaluate((el) => ({
        mode: el.closest('[data-ai-mode]')?.getAttribute('data-ai-mode'),
        primary: getComputedStyle(el).getPropertyValue('--ai-primary').trim(),
        background: getComputedStyle(el).backgroundColor,
      }));
    try {
      await page.goto(origin + '/', { waitUntil: 'load' });
      await table.waitFor();
      assert.equal(await rows.count(), 1);
      const light = await themeColors();
      assert.equal(light.mode, 'light');
      assert.equal(light.primary, catalog.palettes.light.primary);
      assert(!['transparent', 'rgba(0, 0, 0, 0)'].includes(light.background));
      await submit.click();
      await page.getByText('请填写客户名称', { exact: true }).waitFor();
      await page.getByText('请选择发货仓', { exact: true }).waitFor();
      assert.equal(await modal.count(), 0);
      await page.getByRole('textbox', { name: '客户名称' }).fill('云岭书店');

      await button('发货仓').click();
      assert.equal(await page.getByRole('listbox').getAttribute('aria-multiselectable'), 'true');
      assert.equal(await option('广州仓').getAttribute('aria-disabled'), 'true');
      await option('东莞一仓').click();
      const search = page.getByRole('combobox', { name: '搜索发货仓' });
      await search.fill('深圳');
      await search.press('ArrowDown');
      await search.press('Enter');
      await search.press('Escape');
      await button('移除 深圳二仓').click();
      assert.deepEqual((await getFields()).stores, ['0']);
      await button('发货仓').click();
      await option('深圳二仓').click();
      await page.keyboard.press('Escape');

      const min = page.getByRole('slider', { name: '预算下限' });
      const max = page.getByRole('slider', { name: '预算上限' });
      await min.press('ArrowRight');
      await max.press('ArrowLeft');
      assert.equal(await min.inputValue(), '150');
      assert.equal(await max.inputValue(), '350');
      const half = page.getByRole('radio', { name: '4.5 星', exact: true });
      await half.check();
      assert(await half.isChecked());
      const expected = {
        customer: '云岭书店',
        stores: ['0', 'sz'],
        budget: ['150', '350'],
        rating: '4.5',
      };
      assert.deepEqual(await getFields(), expected);
      await screenshot('light-draft');

      await button('切换主题').click();
      const dark = await themeColors();
      assert.equal(dark.mode, 'dark');
      assert.equal(dark.primary, catalog.palettes.dark.primary);
      assert.notEqual(dark.background, light.background);
      assert.deepEqual(await getFields(), expected);
      await submit.click();
      await modal.waitFor();
      const text = await modal.innerText();
      for (const summary of ['云岭书店', '东莞一仓、深圳二仓', '150 至 350 元', '4.5 星']) {
        assert(text.includes(summary), 'Missing confirmation value ' + summary);
      }
      await screenshot('dark-confirm');
      await page.keyboard.press('Escape');
      await modal.waitFor({ state: 'hidden' });
      await page.waitForFunction(
        () => document.activeElement?.textContent?.trim() === '提交核对',
      );
      assert.equal(await rows.count(), 1);
      assert.deepEqual(await getFields(), expected);

      await submit.click();
      await modal.getByRole('button', { name: '确认入单' }).click();
      await page.getByText('已创建订单 #1002', { exact: true }).waitFor();
      assert.equal(await rows.count(), 2);
      assert.deepEqual(await getFields(), {
        customer: '',
        stores: [],
        budget: ['100', '400'],
        rating: '3',
      });
      await table.getByRole('button', { name: '评分' }).click();
      assert.deepEqual(await rows.first().locator('td').allTextContents(), [
        '#1002',
        '云岭书店',
        '东莞一仓、深圳二仓',
        '150 至 350 元',
        '4.5 星',
      ]);
      await table.getByRole('button', { name: '评分' }).click();
      assert.equal(await rows.first().locator('td').first().textContent(), '#1001');
      await button('切换主题').click();
      assert.equal((await themeColors()).mode, 'light');
      assert.equal(await rows.count(), 2);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert(overflow <= 1, 'Viewport overflow ' + overflow + 'px');
      await screenshot('orders');
      assert.deepEqual(errors, []);
      report.runs.push({
        width,
        light,
        dark,
        draft: expected,
        saved: '#1002',
        rows: 2,
        overflow,
        errors,
      });
      console.log('Order workflow passed at ' + width + 'px');
    } catch (cause) {
      await screenshot('failure').catch(() => {});
      console.error('Browser errors', errors);
      throw cause;
    } finally {
      await page.close();
    }
  }
  writeFileSync('artifacts/verified.json', JSON.stringify(report, null, 2) + '\n');
  console.log(pkg.name, pkg.version, 'installed tarball and production build verified');
} finally {
  await browser?.close();
  await server.close();
}
