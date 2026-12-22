import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build, preview, normalizePath } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const report = { expected: 0, total: 0, passed: [], failures: [], recovered: [] };
const short = (error) => String(error?.message ?? error).slice(0, 550);
let browser, server, outDir;

function installedComponents() {
  const library = join(realpathSync(join(root, 'node_modules')), 'aideal-ui');
  assert.equal(realpathSync(library), library, 'Expected a real installed package');
  const file = realpathSync(fileURLToPath(import.meta.resolve('aideal-ui/components.json')));
  assert(file.startsWith(join(library, 'dist') + sep), 'Catalog outside installed package');
  const catalog = JSON.parse(readFileSync(file, 'utf8'));
  const names = catalog.exports
    .filter((entry) => entry.kind === 'component')
    .map((entry) => entry.name)
    .sort();
  const coverage = JSON.parse(readFileSync(join(library, 'dist', 'coverage.json'), 'utf8'));
  report.expected = coverage.entryCount;
  assert(report.expected > 0);
  for (const item of catalog.exports.filter((entry) => entry.kind === 'component')) {
    assert(/^[A-Za-z][A-Za-z0-9]*$/.test(item.name));
    assert.equal(
      readFileSync(join(root, 'demos', 'api-' + item.name + '.tsx'), 'utf8'),
      item.example,
      'Example differs from package: ' + item.name,
    );
  }
  report.version = catalog.version;
  report.total = names.length;
  assert.equal(catalog.name, 'aideal-ui');
  assert.equal(names.length, report.expected, 'Unexpected component count in installed package');
  assert.equal(new Set(names).size, names.length, 'Duplicate names in installed package');
  return { names, library };
}

async function inspect(context, origin, names, name) {
  // A fresh document for every case prevents previous samples or timers from satisfying the check.
  const page = await context.newPage();
  const issues = [];
  const diagnostics = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', (error) => issues.push('pageerror: ' + short(error)));
  page.on('crash', () => issues.push('Page crashed'));
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.push(message.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) issues.push(res.status() + ' ' + res.url());
  });
  page.on('requestfailed', (req) => issues.push('Request failed: ' + req.url()));
  await page.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    issues.push('Unexpected external request: ' + url.href);
    return route.abort();
  });
  try {
    await page.goto(origin + '/samples.html', { waitUntil: 'load' });
    const entries = await page.evaluate(() => window.sampleHarness?.names);
    assert(Array.isArray(entries), 'The browser did not load the sample harness');
    const missing = names.filter((key) => !entries.includes(key));
    const extra = entries.filter((key) => !names.includes(key));
    if (missing.length || extra.length) {
      report.mismatch = { missing, extra };
      throw new Error('Runtime sample names differ from installed components.json');
    }
    await page.evaluate((key) => window.sampleHarness.mount(key), name);
    const mounted = (key) => {
      const host = document.getElementById('sample');
      return host?.dataset.mounted === key && host.childElementCount > 0;
    };
    await page.waitForFunction(mounted, name);
    if (name === 'ErrorBoundary' || name === 'Transition') {
      // Both examples intentionally parse "{" and exercise the same in-app error boundary.
      // React 18 may log that caught SyntaxError. Require the complete recovery interaction
      // before accepting exactly that diagnostic. Never exempt uncaught page errors.
      const expected = await page.evaluate(() => {
        try {
          JSON.parse('{');
        } catch (error) {
          return String(error);
        }
      });
      await page.getByRole('button', { name: '加载示例', exact: true }).click();
      await page.locator('#sample').getByText('已恢复', { exact: true }).waitFor();
      const index = diagnostics.findIndex((text) => text.split('\n')[0] === expected);
      if (index >= 0) diagnostics.splice(index, 1);
      report.recovered.push(name);
    }
    await page.evaluate(
      () =>
        new Promise((ready) =>
          requestAnimationFrame(() => requestAnimationFrame(() => ready(true))),
        ),
    );
    if (name === 'InfiniteScroll') await page.waitForTimeout(450);
    assert(await page.evaluate(mounted, name), 'Sample disappeared after mounting');
    await page.evaluate(() => window.sampleHarness.unmount());
    await page.waitForFunction(() => {
      const host = document.getElementById('sample');
      return host && !host.dataset.mounted && host.childNodes.length === 0;
    });
  } catch (error) {
    issues.push(short(error));
  } finally {
    await page.close().catch((error) => issues.push(short(error)));
  }
  issues.push(...diagnostics.map((message) => 'console.error: ' + short(message)));
  if (issues.length) {
    report.failures.push({ name, issues: [...new Set(issues)].map(short) });
  } else {
    report.passed.push(name);
  }
}

async function run() {
  const { names, library } = installedComponents();
  outDir = mkdtempSync(join(root, '.samples-build-'));
  const config = {
    root,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: 'error',
    mode: 'production',
  };
  const result = await build({
    ...config,
    build: {
      outDir,
      emptyOutDir: false,
      target: 'es2022',
      reportCompressedSize: false,
      rollupOptions: { input: join(root, 'samples.html') },
    },
  });
  const installedPrefix = normalizePath(join(library, 'dist', 'esm')) + '/';
  const output = [result].flat().flatMap((item) => item.output);
  assert(
    output.some(
      (chunk) =>
        chunk.type === 'chunk' &&
        Object.keys(chunk.modules).some((id) => normalizePath(id).startsWith(installedPrefix)),
    ),
    'The production build did not use the installed package',
  );
  server = await preview({
    ...config,
    build: { outDir },
    preview: { host: '127.0.0.1', port: 0, strictPort: false },
  });
  const address = server.httpServer.address();
  assert(address && typeof address === 'object');
  const origin = 'http://127.0.0.1:' + address.port;
  const channel =
    process.env.CHROME_CHANNEL ||
    (existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined);
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel },
  );
  report.chrome = browser.version();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  for (const name of names) {
    await inspect(context, origin, names, name);
    if (report.mismatch) break;
  }
}

try {
  await run();
} catch (error) {
  report.error = short(error);
} finally {
  await browser?.close().catch((error) => {
    report.error ??= short(error);
  });
  await server?.close().catch((error) => {
    report.error ??= short(error);
  });
  if (outDir) rmSync(outDir, { recursive: true, force: true });
  report.stats = {
    passed: report.passed.length,
    failed: report.failures.length,
    untested:
      Math.max(report.total, report.expected) - report.passed.length - report.failures.length,
  };
  report.ok =
    !report.error && !report.failures.length && report.passed.length === report.expected;
  writeFileSync(join(root, 'samples-result.json'), JSON.stringify(report) + '\n');
  console.log('AiDeal UI samples', JSON.stringify(report.stats));
  if (!report.ok) {
    console.error(report.error ?? JSON.stringify(report.failures));
    process.exitCode = 1;
  }
}
