import ts from 'typescript';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const catalog = JSON.parse(fs.readFileSync('dist/components.json', 'utf8'));
const cases = [
  [
    '多选标签',
    'Select',
    'aria-label="门店" options={[]} mode="multiple" value={[0]} onChange={keys=>keys.map(String)}',
    'aria-label="门店" options={[]} mode="multiple" value={0}',
  ],
  [
    '树形多选',
    'TreeSelect',
    'aria-label="区域" treeData={[]} multiple defaultValue={[0]} onChange={keys=>keys.map(String)}',
    'aria-label="区域" treeData={[]} multiple value={null}',
  ],
  ['提交表单', 'Button', 'htmlType="submit"', 'htmlType="primary"'],
  [
    '二维码',
    'QRCode',
    'label="演示" value="42" status="expired"',
    'label="演示" value="42" status="disabled"',
  ],
  [
    '模态框',
    'Modal',
    'title="确认" open onCancel={()=>{}}',
    'title="确认" visible onCancel={()=>{}}',
  ],
  [
    '单行文本',
    'Input',
    'onValueChange={(s:string)=>s.trim()}',
    'onValueChange={(n:number)=>n.toFixed(2)}',
  ],
  ['对话消息', 'Sender', 'onSubmit={()=>{}}', 'onSubmit="send"'],
];
const directory = '.generated/evaluation';
fs.mkdirSync(directory, { recursive: true });
for (const [term, name, good, bad] of cases) {
  const item = catalog.exports.find((x) => x.name === name && x.description.includes(term));
  assert(item?.example, 'Missing retrieval result: ' + term);
  for (const [kind, attrs] of [
    ['pass', good],
    ['fail', bad],
  ]) {
    const source =
      'import {' +
      name +
      "} from 'aideal-ui';\nexport const example=<" +
      name +
      ' ' +
      attrs +
      '/>;\n';
    fs.writeFileSync(directory + '/' + name + '-' + kind + '.tsx', source);
  }
}
const config = ts.parseJsonConfigFileContent(
  {
    compilerOptions: {
      strict: true,
      skipLibCheck: true,
      module: 'ESNext',
      moduleResolution: 'Bundler',
      target: 'ES2020',
      jsx: 'react-jsx',
      baseUrl: '.',
      paths: { 'aideal-ui': ['dist/esm/index.d.ts'] },
    },
    include: [directory + '/*.tsx'],
  },
  ts.sys,
  process.cwd(),
);
const program = ts.createProgram(config.fileNames, config.options);
assert.equal(program.getRootFileNames().length, cases.length * 2);
for (const file of program.getRootFileNames()) {
  const errors = program.getSemanticDiagnostics(program.getSourceFile(file));
  if (file.endsWith('-pass.tsx')) assert.equal(errors.length, 0, file + ' should compile');
  else
    assert.ok(
      errors.some((e) => [2322, 2741, 2769, 2739].includes(e.code)),
      file + ' should fail for props',
    );
}
console.log(cases.length + ' retrieval checks and ' + cases.length * 2 + ' type fixtures passed');
