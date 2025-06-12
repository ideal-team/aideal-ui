import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import ts from 'typescript';

// 在内存中去掉反例的错误抑制注释，检查它们究竟错在哪里。源文件保持原样。
const file = resolve('checks/examples.tsx');
const source = readFileSync(file, 'utf8');
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
const host = ts.createCompilerHost(options);
const read = host.readFile;
host.readFile = path => resolve(path) === file ? source.replaceAll('@ts-expect-error', '') : read(path);
const program = ts.createProgram([file], options, host);
const errors = ts.getPreEmitDiagnostics(program);
const sample = program.getSourceFile(file);
const lines = source.split(/\r?\n/);
const expected = lines.flatMap((line, index) => {
  const match = line.match(/@ts-expect-error TS(\d+)/);
  return match ? [[index + 1, Number(match[1])]] : [];
});
const diagnose = process.argv.includes('--diagnose');
const actual = errors.map(error => {
  const line = error.file?.getLineAndCharacterOfPosition(error.start).line;
  const text = error.file === sample ? lines[line].trim() : error.file?.fileName;
  if (diagnose) {
    console.log(text);
    console.log('TS' + error.code, ts.flattenDiagnosticMessageText(error.messageText, '\n'));
  }
  return [error.file === sample ? line : error.file?.fileName, error.code];
});
const examples = sample.statements.filter(ts.isVariableStatement)
  .map(node => node.declarationList.declarations[0].initializer.getText(sample));
assert.equal(examples.length, 2, '保留两个已审核的正例');
assert.equal(expected.length, 3, '保留三个带错误编号的反例');
assert.deepEqual(actual, expected, '检查反例是否仍在预期位置、因预期的类型错误而失败');
console.log('[类型] 2 个正例通过，3 个反例均被拒绝');
if (diagnose) process.exit(0);

// 契约是给人和 AI 读的。属性名要能从真实的 ButtonProps 得到，示例要出自通过检查的正例。
const card = JSON.parse(readFileSync('ai/button.json', 'utf8'));
const api = await import('../.build/src/Button.js');
assert.deepEqual(Object.keys(api), [card.exportName], '导出名与契约不符');
const src = program.getSourceFile(resolve('src/Button.tsx'));
const button = src.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === card.exportName);
assert.ok(button, '没有找到契约声明的按钮函数');
const props = program.getTypeChecker().getTypeAtLocation(button.parameters[0]);
const keys = props.getProperties().map(p => p.name);
assert.deepEqual(Object.keys(card.props).sort(), keys.sort(), '属性名与契约不符');
assert.deepEqual(card.examples, examples, '手写样例与通过类型检查的 JSX 不符');
console.log('[契约] Button 导出名、公开属性与示例已核对');

// 渲染的是本地已审核的代码，不执行契约中的字符串。
const { save, submit } = await import('../.build/checks/examples.js');
assert.equal(render(save), '<button type="button" disabled="">保存</button>');
assert.equal(render(submit), '<button type="submit">提交订单</button>');
assert.equal(render(createElement(api.Button, null, '<b>A&B</b>')),
  '<button type="button">&lt;b&gt;A&amp;B&lt;/b&gt;</button>');
console.log('[渲染] 默认类型、显式提交、禁用和文本转义通过');
