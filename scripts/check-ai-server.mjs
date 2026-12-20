import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createAiServer, settings } from './ai-server.mjs';

const key = 'test-fixture-only';
const config = settings({ SILICONFLOW_API_KEY: key, DEFAULT_MODEL: 'demo-model' }, {});
assert.throws(() => settings({ SILICONFLOW_BASE_URL: 'https://example.org/v1' }, {}));
assert.throws(() => settings({ DEFAULT_MODEL: '"><script>' }, {}));
const task = '只能从现有部门中选一个';
const input = { component: 'Select', task };
const code = 'export default () => <Select aria-label="部门" options={[]} value={0} />;';
const received = [];
let reply = code;
let rejectNext = false;
let cancelNext = false;
let onCancelled;
async function* model({ model, apiKey, messages, maxTokens, signal }) {
  assert.equal(model, 'demo-model');
  assert.equal(apiKey, key);
  received.push(messages);
  if (rejectNext) throw Object.assign(new Error(key), { code: 'AUTH' });
  if (maxTokens === 384) {
    yield '{"picks":[{"name":"Missing","reason":"不存在"},{"name":"Select","reason":"选择部门"}]}';
    return;
  }
  yield "import { Select } from 'aideal-ui';\n";
  if (cancelNext) {
    await once(signal, 'abort', { signal: AbortSignal.timeout(8000) });
    onCancelled();
    return;
  }
  yield reply;
}

const server = createAiServer(config, model);
const offline = createAiServer(settings({}, {}), model);
async function listen(instance) {
  instance.listen(0, '127.0.0.1');
  await once(instance, 'listening');
  return 'http://127.0.0.1:' + instance.address().port;
}
const origin = await listen(server);
const local = await listen(offline);
const post = (body, path = 'generate', url = origin, headers = {}) =>
  fetch(url + '/api/' + path, {
    method: 'POST',
    headers: { origin: url, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
try {
  const html = await (await fetch(origin)).text();
  assert.match(html, /<meta name="aideal-model" content="demo-model">/);
  assert.ok(!html.includes(key));
  assert.ok(!(await (await fetch(local)).text()).includes('<meta name="aideal-model"'));
  for (const file of ['.env.local', 'scripts/ai-server.mjs', 'package.json']) {
    assert.equal((await fetch(origin + '/' + file)).status, 404);
  }
  assert.equal((await post(input, 'generate', local)).status, 503);
  assert.equal(
    (await post(input, 'generate', origin, { origin: 'https://example.org' })).status,
    403,
  );
  assert.equal(
    (await post(input, 'generate', origin, { 'content-type': 'text/plain' })).status,
    403,
  );
  for (const invalid of [
    { ...input, model: 'other' },
    { task },
    { ...input, component: 'useTextStream' },
    { ...input, task: ' ' },
    { ...input, task: 'x'.repeat(9000) },
  ]) {
    assert.equal((await post(invalid)).status, 400);
  }
  assert.equal(received.length, 0);
  const result = await post({ task }, 'recommend');
  assert.deepEqual(await result.json(), { picks: [{ name: 'Select', reason: '选择部门' }] });
  assert.equal(received[0][1].content, task);
  const answer = await post(input);
  assert.match(answer.headers.get('content-type'), /ndjson/);
  const events = (await answer.text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.deepEqual(events.at(-1), { done: true, code: events[0].delta + code, diagnostics: [] });
  assert.ok(received[1][0].content.includes('<Demo />'));
  assert.ok(received[1][0].content.includes('as const'));
  assert.ok(received[1][1].content.includes('重载 2'));
  assert.ok(received[1][1].content.includes(task));
  reply = code.replace('export default', 'export const Demo =');
  const invalid = await post(input);
  const last = JSON.parse((await invalid.text()).trim().split('\n').at(-1));
  assert.equal(last.done, true);
  assert.match(last.diagnostics[0], /默认导出/);
  reply = code;
  cancelNext = true;
  const cancelled = new Promise((resolve) => {
    onCancelled = resolve;
  });
  const partial = await post(input);
  await partial.body.cancel();
  await Promise.race([
    cancelled,
    new Promise((_, reject) => setTimeout(() => reject(Error('cancel timeout')), 5000).unref()),
  ]);
  rejectNext = true;
  const denied = await post(input);
  assert.equal(denied.status, 502);
  assert.ok(!(await denied.text()).includes(key));
  console.log(
    'Local model server passed: same origin, file allowlist, limits, stream, type check, abort and sanitized errors.',
  );
} finally {
  for (const service of [server, offline]) {
    service.close();
    service.closeAllConnections();
  }
}
