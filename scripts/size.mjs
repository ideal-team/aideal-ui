import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build, normalizePath } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const entry = normalizePath(fileURLToPath(new URL('../__size_entry__.js', import.meta.url)));
// Keep the public package self-reference and its exports map in the test.
const peers = /^(react|react-dom)(\/|$)/;

async function measure(name, binding, limitKiB) {
  // A visible use prevents Rollup from dropping the entire import.
  const source = `import ${binding} from 'aideal-ui'; globalThis.__aidealSize = ${name};`;
  const result = await build({
    root,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [
      {
        name: 'size-entry',
        resolveId(id) {
          if (id === entry) return entry;
        },
        load(id) {
          if (id === entry) return source;
        },
      },
    ],
    build: {
      write: false,
      target: 'es2020',
      minify: 'esbuild',
      reportCompressedSize: false,
      rollupOptions: {
        input: entry,
        external: (id) => peers.test(id),
        output: { format: 'es', inlineDynamicImports: true },
      },
    },
  });
  const chunks = [result]
    .flat()
    .flatMap((r) => r.output)
    .filter((f) => f.type === 'chunk');
  assert.equal(chunks.length, 1, `${name}: expected a single JS chunk`);
  const [chunk] = chunks;
  for (const id of chunk.imports) assert(peers.test(id), `${name}: unexpected external ${id}`);
  const modules = Object.entries(chunk.modules)
    .filter(([, metadata]) => metadata.renderedLength > 0)
    .map(([id]) => normalizePath(id));
  if (process.env.SIZE_DEBUG) console.error(name, modules);
  return {
    name,
    modules,
    bytes: Buffer.byteLength(chunk.code),
    gzip: gzipSync(chunk.code, { level: 9 }).length,
    budget: limitKiB * 1024,
  };
}

const button = await measure('Button', '{ Button }', 4);
const qr = await measure('QRCode', '{ QRCode }', 11);
const all = await measure('UI', '* as UI', 108);
const rows = [button, qr, all];
console.table(rows.map(({ modules, ...row }) => ({ ...row, modules: modules.length })));

function expectModule(row, part, included) {
  const found = row.modules.some((id) => id.includes(part));
  assert.equal(found, included, `${row.name}: ${included ? 'missing' : 'unexpected'} ${part}`);
}

for (const part of ['/dist/esm/extras/QRCode.js', '/qrcode.react/']) {
  expectModule(button, part, false);
  expectModule(qr, part, true);
  expectModule(all, part, true);
}
expectModule(button, '/dist/esm/button.js', true);
expectModule(qr, '/dist/esm/button.js', false);
expectModule(all, '/dist/esm/button.js', true);
expectModule(all, '/dist/esm/controls/FormList.js', true);
for (const part of ['/dist/esm/data/Table.js', '/dist/esm/ai/', '/dist/esm/controls/']) {
  expectModule(button, part, false);
  expectModule(all, part, true);
}
assert(
  all.gzip > Math.max(button.gzip, qr.gzip),
  'Full library must exceed either individual import',
);
for (const { name, gzip, budget } of rows) {
  assert(gzip <= budget, `${name}: gzip ${gzip} bytes exceeds ${budget} bytes`);
}
