import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
const require = createRequire(import.meta.url);
const esm = await import('aideal-ui');
const cjs = require('aideal-ui');
for (const lib of [esm, cjs]) assert.equal(lib.cx('ai', false, 'ready'), 'ai ready');
assert.deepEqual(
  Object.keys(esm).sort(),
  Object.keys(cjs)
    .filter((k) => k !== '__esModule')
    .sort(),
);
for (const p of ['dist/esm/index.d.ts', require.resolve('aideal-ui/style.css')])
  assert.ok(statSync(p).size);
console.log('Verified runtime exports:', Object.keys(esm).length);
