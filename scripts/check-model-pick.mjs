import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickMessages, parsePicks } from './model-pick.mjs';
import { streamModel } from './model-stream.mjs';

const items = JSON.parse(
  readFileSync(new URL('../dist/components.json', import.meta.url)),
).exports;
const task = '员工只能从现有部门中选择一个归属部门';
const messages = pickMessages(items, task);
assert.equal(messages.length, 2);
assert.deepEqual(messages[1], { role: 'user', content: task });
assert.equal(messages[0].role, 'system');
const catalog = items
  .filter((item) => item.kind === 'component')
  .map(({ name, description }) => ({ name, description }));
assert.deepEqual(messages, pickMessages(catalog, task));
assert.ok(!messages[0].content.includes(task));
assert.deepEqual(
  messages[0].content.split('\n').slice(-catalog.length),
  catalog.map(({ name, description }) => name + '\t' + description),
);

const pick = { name: 'Select', reason: '限制用户在已有的部门列表中单选。' };
const second = { name: 'RadioGroup', reason: '部门较少时可直接展示全部选项。' };
const third = { name: 'TreeSelect', reason: '支持按组织层级选择部门。' };
const expected = [pick, second, third];
for (const payload of [expected, { picks: expected }]) {
  const raw = JSON.stringify(payload);
  for (const text of [raw, '```json\n' + raw + '\n```', '  ```\r\n' + raw + '\r\n```  ']) {
    assert.deepEqual(parsePicks(text, items), expected);
  }
}
const candidates = [
  null,
  true,
  { name: 'Unknown', reason: '无效组件' },
  { name: 'pageRange', reason: '工具函数' },
  { name: 'select', reason: '大小写错误' },
  { name: ['Select'], reason: '类型错误' },
  { name: 'Select', reason: 1 },
  { name: 'Select', reason: ' ' },
  { name: 'Select', reason: '多\n行' },
  { name: 'Select', reason: '长'.repeat(81) },
  { ...pick, reason: ' ' + pick.reason + ' ', extra: 'ignored' },
  { ...pick, reason: '重复推荐' },
  second,
  third,
  { name: 'NativeSelect', reason: '还有一个可用选择。' },
];
assert.deepEqual(parsePicks(JSON.stringify(candidates), items), expected);
for (const text of [
  null,
  '',
  'null',
  '{}',
  '{"picks":{}}',
  'invalid',
  '[]',
  ' '.repeat(8192) + JSON.stringify([pick]),
]) {
  assert.deepEqual(parsePicks(text, items), []);
}

let maxTokens;
const reply = {
  choices: [{ delta: { content: JSON.stringify([pick]) }, finish_reason: 'stop' }],
};
const pieces = await Array.fromAsync(
  streamModel({
    baseUrl: 'https://example.invalid/v1',
    apiKey: 'fixture-only',
    model: 'fixture-model',
    messages,
    maxTokens: 384,
    fetchImpl: async (_, init) => {
      maxTokens = JSON.parse(init.body).max_tokens;
      return new Response('data: ' + JSON.stringify(reply) + '\n\n');
    },
  }),
);
assert.equal(maxTokens, 384);
assert.deepEqual(parsePicks(pieces.join(''), items), [pick]);
console.log(
  'Model selection checked offline:',
  catalog.length,
  'components, compact input and validated picks',
);
