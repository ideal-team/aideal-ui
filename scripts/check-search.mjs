import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as ui from 'aideal-ui';
import { members } from './component-members.mjs';
import { searchComponents } from './component-search.mjs';

const catalog = JSON.parse(readFileSync(new URL('../dist/components.json', import.meta.url)));
const items = Object.freeze(catalog.exports);
const components = items.filter((item) => item.kind === 'component');
const cases = [
  ['只能从现有部门中选一个', 'Select'],
  ['允许自由输入新邮箱', 'AutoComplete'],
  ['按列排序和筛选', 'Table'],
  ['多选标签', 'Select'],
  ['树形多选', 'TreeSelect'],
  ['提交表单', 'Button'],
  ['二维码', 'QRCode'],
  ['模态框', 'Modal'],
  ['单行文本', 'Input'],
  ['对话消息', 'Sender'],
  ['部门', 'Select'],
  ['自动补全', 'AutoComplete'],
  ['表格', 'Table'],
  ['分页', 'Pagination'],
  ['  sElEcT  ', 'Select'],
  ['Ｔｒｅｅ－Ｓｅｌｅｃｔ', 'TreeSelect'],
  ['Form.Item', 'FormItem'],
  ['查看 Input.TextArea 的参数', 'TextArea'],
  ['input . TEXTAREA', 'TextArea'],
  ['用DatePicker.RangePicker选日期', 'RangePicker'],
  ['Input.TextAreaFoo', 'Input'],
  ['Ｔｙｐｏｇｒａｐｈｙ．Ｌｉｎｋ', 'Link'],
  ['FloatButton.BackTop', 'BackTop'],
  ['Grid.Col', 'Col'],
  ['Grid.Row', 'Row'],
  ['查看 Table 的参数', 'Table'],
];
for (const [member, name] of members) {
  const [owner, key] = member.split('.');
  assert.ok(ui[name] && ui[owner][key] === ui[name], member);
  cases.push([member, name], ['<' + member + ' />', name], [member + '的示例', name]);
}
assert.ok(!searchComponents(items, 'NotForm.Item').some((item) => item.name === 'FormItem'));
for (const [query, name] of cases) {
  const expected = components.find((item) => item.name === name);
  assert.ok(expected, name);
  for (const list of [components, items]) {
    assert.equal(searchComponents(list, query)[0], expected, query);
  }
}

for (const term of ['', '   ', 'zzzznone', '这是一个不存在的需求', '火星气象雷达']) {
  assert.deepEqual(searchComponents(items, term), []);
}
for (const item of items) {
  assert.equal(searchComponents(items, item.name)[0], item, item.name);
}
assert.ok(searchComponents(items, '分页').some((item) => item.name === 'pageRange'));
assert.deepEqual(searchComponents([], '部门'), []);
assert.deepEqual(searchComponents(components, 'useFormField'), []);

const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
assert.equal(JSON.parse(run('search', '部门'))[0].name, 'Select');
assert.equal(JSON.parse(run('search', '查看 Input.TextArea 的参数'))[0].name, 'TextArea');
assert.deepEqual(JSON.parse(run('search', '火星气象雷达')), []);
const info = JSON.parse(run('info', 'Select', 'value'));
assert.equal(info.version, catalog.version);
assert.deepEqual(
  info.variants.map((p) => p.variant),
  [1, 2],
);
assert.match(info.variants[0].type, /TreeKey.*null/);
assert.match(info.variants[1].type, /TreeKey\[\]/);
assert.equal(
  run('example', 'Select'),
  items.find((item) => item.name === 'Select').example.trim(),
);
assert.equal(JSON.parse(run('info', 'Button')).name, 'Button');

for (const args of [
  ['info', 'Select', 'invented'],
  ['example', '../package.json'],
  ['unknown'],
]) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.ok(result.stderr.trim());
}
console.log(cases.length, 'search cases,', items.length, 'exact names and CLI checks passed');
