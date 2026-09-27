import { strict as assert } from 'node:assert';
import { draft, syncDraft } from './csdn-sync.mjs';
const chapter = {
  id: '01',
  title: '示例',
  commit: 'd'.repeat(40),
  sourceUrl: 'https://example.org/source',
  commitUrl: 'https://example.org/commit',
  sources: [{ path: 'src/a.ts', url: 'https://example.org/a' }],
  tests: [],
};
const input = draft(chapter, '# 01 · 示例\n\n正文\n');
assert.equal(input.draft, true);
assert.deepEqual(input.platforms, ['csdn']);
assert.ok(input.markdown.startsWith('正文\n'));
assert.ok(input.markdown.includes(chapter.commit));
assert.throws(() => draft(chapter, '# 02 · 示例'));
const events = [];
let local;
const record = (s) => {
  local = s;
};
await assert.rejects(
  syncDraft(input, local, record, async (name) => {
    events.push(name);
    throw Error('timeout');
  }),
);
assert.equal(local, 'pending');
const responses = [
  { status: 'queued' },
  { status: 'completed', results: [{ platform: 'csdn', success: true }] },
];
const lookup = async (name, args) => {
  events.push(name);
  assert.deepEqual(args, { idempotencyKey: input.idempotencyKey });
  return responses.shift();
};
await syncDraft(input, local, record, lookup, async () => {});
assert.equal(local, 'saved');
await syncDraft(input, local, record, lookup);
assert.deepEqual(events, ['sync_article', 'get_sync_task', 'get_sync_task']);
for (const [response, state] of [
  [{ status: 'completed' }, 'unknown'],
  [{ status: 'success', results: { csdn: { success: false } } }, 'failed'],
  [{ status: 'success', results: [{ platform: 'other', success: true }] }, 'unknown'],
  [{ status: 'success', idempotencyKey: 'someone-else' }, 'unknown'],
  [{ task: { status: 'succeeded' } }, 'saved'],
  [{ status: 'running' }, 'pending'],
])
  assert.equal(
    await syncDraft(
      input,
      'pending',
      record,
      async () => response,
      async () => {},
    ),
    state,
  );
console.log('CSDN dry-run tests passed (no network)');
