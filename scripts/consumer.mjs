import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const load = createRequire(import.meta.url);
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'aideal-consumer-'));
const installed = join(dir, 'node_modules', pkg.name);
const localPackage = (name) => realpathSync(join(root, 'node_modules', name));
function npm(cwd, ...args) {
  // Restrict npm's logs, cache and lifecycle scripts to the verification boundary.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.toLowerCase().startsWith('npm_config_')),
  );
  return execFileSync(
    'npm',
    [
      ...args,
      '--ignore-scripts',
      '--offline',
      '--cache',
      join(dir, 'cache'),
      '--no-audit',
      '--no-fund',
      '--no-update-notifier',
    ],
    { cwd, env, encoding: 'utf8' },
  );
}
function run(...args) {
  execFileSync(process.execPath, args, {
    cwd: dir,
    stdio: 'inherit',
    env: { ...process.env, NODE_PATH: '', NODE_ENV: 'production' },
  });
}

try {
  assert.ok(existsSync(join(root, 'dist/esm/index.js')), 'Run pnpm build before pnpm consumer');
  const [info] = JSON.parse(npm(root, 'pack', '--json', '--pack-destination', dir));
  assert.equal(info.name, 'aideal-ui');
  assert.equal(info.version, pkg.version);
  assert.ok(pkg.dependencies?.['qrcode.react'], 'Declare qrcode.react as a runtime dependency');
  assert.ok(info.files.some((file) => file.path === 'LICENSE'));
  assert.ok(!info.files.some((file) => /^(?:src|tests|column|node_modules)\//.test(file.path)));
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'aideal-consumer', private: true, type: 'module' }),
  );
  // Local immutable runtime dependencies keep this test independent of a registry.
  const deps = Object.keys(pkg.dependencies ?? {}).map((name) => 'file:' + localPackage(name));
  npm(
    dir,
    'install',
    '--no-save',
    '--package-lock=false',
    '--legacy-peer-deps',
    '--install-links=true',
    './' + info.filename,
    ...deps,
  );
  assert.ok(!lstatSync(installed).isSymbolicLink(), 'Expected a real tarball installation');
  for (const id of ['react', 'react-dom', '@types/react', '@types/react-dom']) {
    const target = join(dir, 'node_modules', id);
    mkdirSync(dirname(target), { recursive: true });
    symlinkSync(localPackage(id), target, 'junction');
  }

  writeFileSync(
    join(dir, 'consumer.tsx'),
    `
    import { Button, Table, type TableColumn, Sender, Input, Typography } from 'aideal-ui';
    import { createRef } from 'react';
    // An inferred DOMElement leaks version-specific event types and requires a ref.
    const heading: ReturnType<typeof Typography.Title> = <h2>订单</h2>;
    const link = <Button ref={createRef<HTMLAnchorElement>()} href="/orders">订单</Button>;
    type Order = {id:number; amount:number};
    const columns: TableColumn<Order>[]=[{key:'amount',title:'金额',dataIndex:'amount'}];
    const orders = <Table<Order> rowKey="id" caption="订单" columns={columns} dataSource={[]}/>;
    const memo = <Input.TextArea onPressEnter={event=>event.currentTarget.rows}/>;
    const chat = <Sender onSubmit={text=>text.trim()}/>;
    // @ts-expect-error A link cannot be a submit button
    const bad = <Button href="/orders" htmlType="submit"/>;
    // @ts-expect-error The data key must exist in Order
    const invalid: TableColumn<Order> = {key:'name',title:'金额',dataIndex:'price'};
  `,
  );
  run(
    load.resolve('typescript/bin/tsc'),
    '--strict',
    '--noEmit',
    '--target',
    'ES2022',
    '--module',
    'NodeNext',
    '--moduleResolution',
    'NodeNext',
    '--jsx',
    'react-jsx',
    '--types',
    'react,react-dom',
    'consumer.tsx',
  );

  writeFileSync(
    join(dir, 'check.mjs'),
    `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { readFileSync } from 'node:fs';
    import { createElement as h, version } from 'react';
    import { renderToStaticMarkup } from 'react-dom/server';
    import * as esm from 'aideal-ui';
    const require=createRequire(import.meta.url);
    const cjs=require('aideal-ui');
    const catalog=require('aideal-ui/components.json');
    assert.equal(catalog.version,${JSON.stringify(pkg.version)});
    assert.deepEqual(catalog.exports.map(entry=>entry.name).sort(),Object.keys(esm).sort());
    for (const file of ['llms.txt','llms-full.txt']) {
      const text=readFileSync(require.resolve('aideal-ui/'+file),'utf8');
      assert.ok(text.includes('AiDeal UI '+catalog.version) && text.includes('Button'));
    }
    assert.equal(version, '19.3.1');
    assert.match(import.meta.resolve('aideal-ui'),/\\/dist\\/esm\\/index[.]js$/);
    assert.ok(require.resolve('aideal-ui').replaceAll('\\\\','/').endsWith('/dist/cjs/index.js'));
    assert.deepEqual(Object.keys(esm).sort(),Object.keys(cjs).filter(k=>k!=='__esModule').sort());
    for (const api of [esm,cjs]) {
      const html=renderToStaticMarkup(h(api.ConfigProvider,{mode:'dark'},
        h(api.Button,{type:'primary',loading:true},'下单'),
        h(api.Bubble,{content:'<article>'})
      ));
      assert.match(html,/data-ai-mode="dark"/);
      assert.match(html,/<button [^>]*disabled=""[^>]*>/);
      assert.ok(html.includes('下单')&&html.includes('&lt;article&gt;'));
      assert.match(renderToStaticMarkup(h(api.QRCode,{value:'aideal-ui',label:'示例二维码'})),/<svg/);
    }
  `,
  );
  run('check.mjs');
  // Bundle the public subpath. Missing indirect CSS imports must fail the build.
  const entry = join(dir, 'styles.js');
  writeFileSync(entry, "import 'aideal-ui/style.css';\n");
  const result = await build({
    root: dir,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: 'error',
    build: { write: false, cssMinify: false, rollupOptions: { input: entry } },
  });
  const css = [result]
    .flat()
    .flatMap((bundle) => bundle.output)
    .filter((file) => file.type === 'asset' && file.fileName.endsWith('.css'))
    .map((file) => String(file.source))
    .join('\n');
  for (const selector of [
    /\.ai-btn\s*\{[^}]*--btn-label\s*:/,
    /\.ai-table-scroll\s*\{[^}]*overflow\s*:/,
    /\.ai-sender\s*\{[^}]*display\s*:/,
    /--ai-primary\s*:/,
  ]) {
    assert.match(css, selector, 'Missing CSS: ' + selector);
  }
  console.log(
    'Consumer passed:',
    info.filename,
    '•',
    info.files.length,
    'files • TypeScript, ESM, CJS, SSR, CSS',
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
