import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
const dest = '.generated/demos';
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
const demos = [];
for (const file of fs
  .readdirSync('column')
  .filter((x) => x.endsWith('.md'))
  .sort()) {
  const text = fs.readFileSync('column/' + file, 'utf8');
  const source = [...text.matchAll(/^```tsx\s*\n([\s\S]*?)^```/gm)]
    .map((x) => x[1])
    .find((x) => x.includes('export default'));
  if (!source) continue;
  const id = 'C' + file.split('-')[0];
  const args = file.endsWith('-button.md')
    ? 'save={async()=>{await new Promise(r=>setTimeout(r,500))}}'
    : file.endsWith('-ai-streaming.md')
      ? 'id="one" text="订单已发货，下一站上海。" busy={false}'
      : '';
  demos.push({ id, file, args });
  fs.writeFileSync(dest + '/' + id + '.tsx', source);
}
const imports = demos.map((d) => 'import ' + d.id + " from './" + d.id + "'").join('\n');
const map = demos
  .map((d) => JSON.stringify(d.file) + ':()=> <' + d.id + ' ' + d.args + '/>')
  .join(',\n');
fs.writeFileSync(
  dest + '/index.tsx',
  imports + '\nexport const demos:Record<string,()=>React.JSX.Element>={\n' + map + '\n}\n',
);
const catalog = JSON.parse(fs.readFileSync('dist/components.json', 'utf8'));
for (const item of catalog.exports) {
  if (item.kind !== 'component') continue;
  assert.ok(item.example, 'Missing example for ' + item.name);
  assert.ok(item.description, 'Missing search terms for ' + item.name);
  fs.writeFileSync(dest + '/api-' + item.name + '.tsx', item.example);
}
const apis = catalog.exports.filter((x) => x.kind === 'component');
const imports2 = apis.map((c) => 'import D' + c.name + " from './api-" + c.name + "'").join('\n');
const index = apis
  .map((c) => {
    const args = demos.find((x) => x.file === c.article)?.args ?? '';
    return JSON.stringify(c.name) + ':()=> <D' + c.name + ' ' + args + '/>';
  })
  .join(',\n');
fs.writeFileSync(
  dest + '/components.tsx',
  imports2 +
    '\nexport const components:Record<string,()=>React.JSX.Element>={\n' +
    index +
    '\n}\n',
);
const settings = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
const config = ts.parseJsonConfigFileContent(
  {
    ...settings,
    compilerOptions: {
      ...settings.compilerOptions,
      rootDir: '.',
      noEmit: true,
      baseUrl: '.',
      paths: { 'aideal-ui': ['dist/esm/index.d.ts'], 'aideal-ui/*': ['dist/esm/*'] },
    },
    include: [dest + '/*.tsx'],
  },
  ts.sys,
  process.cwd(),
);
const program = ts.createProgram(config.fileNames, config.options);
const diagnostics = ts.getPreEmitDiagnostics(program);
if (diagnostics.length) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCurrentDirectory: process.cwd,
      getCanonicalFileName: (x) => x,
      getNewLine: () => '\n',
    }),
  );
  process.exitCode = 1;
} else
  console.log(
    'Examples checked against built declarations:',
    demos.length,
    'articles and',
    catalog.exports.filter((x) => x.kind === 'component').length,
    'API snippets',
  );
