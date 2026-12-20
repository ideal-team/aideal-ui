import assert from 'node:assert/strict';
import { streamModel } from './model-stream.mjs';

const options = {
  baseUrl: 'https://example.invalid/v1/',
  apiKey: 'fixture-only',
  model: 'test-model',
  messages: [{ role: 'user', content: '写一个按钮' }],
};
const delta = (content, finish_reason = null) =>
  'data: ' + JSON.stringify({ choices: [{ delta: { content }, finish_reason }] }) + '\n\n';
const done = 'data: [DONE]\n\n';
const read = (fetchImpl, signal) =>
  Array.fromAsync(streamModel({ ...options, fetchImpl, signal }));
const reply =
  (data, status = 200) =>
  async () =>
    new Response(data, { status });
const failure = (code) => ({ code, message: code });

const bytes = Buffer.from(
  ': keep-alive\r\n\r\n' +
    'data: {"choices":[{"delta":{"reasoning_content":"hidden"}}]}\r\n\r\n' +
    'data: {"choices":[\r\ndata: {"delta":{"content":"按钮"}}]}\r\n\r\n' +
    delta(' 🧩') +
    'data: {"choices":[],"usage":{}}\n\n' +
    done,
);
let request;
const signal = new AbortController().signal;
const pieces = await read(async (url, init) => {
  request = { url, init };
  return new Response(
    new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    }),
  );
}, signal);
assert.deepEqual(pieces, ['按钮', ' 🧩']);
assert.equal(request.url, 'https://example.invalid/v1/chat/completions');
assert.equal(request.init.method, 'POST');
assert.equal(request.init.redirect, 'error');
assert.equal(request.init.signal, signal);
assert.equal(new Headers(request.init.headers).get('authorization'), 'Bearer fixture-only');
assert.deepEqual(JSON.parse(request.init.body), {
  model: options.model,
  messages: options.messages,
  stream: true,
  temperature: 0.1,
  max_tokens: 2048,
});
assert.deepEqual(await read(reply(delta('a') + delta('b', 'stop'))), ['a', 'b']);
assert.deepEqual(await read(reply(delta('text') + done.trim())), ['text']);

for (const [status, code] of [
  [401, 'AUTH'],
  [403, 'AUTH'],
  [429, 'RATE_LIMIT'],
  [503, 'UPSTREAM'],
]) {
  await assert.rejects(read(reply('private provider response', status)), failure(code));
}
for (const [body, code] of [
  [null, 'EMPTY'],
  [delta(' ') + done, 'EMPTY'],
  [delta(null, 'stop'), 'EMPTY'],
  [delta('unfinished'), 'TRUNCATED'],
  [delta('incomplete', 'length') + done, 'TRUNCATED'],
  [delta('filtered', 'content_filter'), 'UPSTREAM'],
  ['data: {"error":{"message":"private provider response"}}\n\n', 'UPSTREAM'],
  ['data: private malformed JSON\n\n', 'UPSTREAM'],
]) {
  await assert.rejects(read(reply(body)), failure(code));
}
let calls = 0;
await assert.rejects(
  read(async () => {
    calls++;
    throw Error('private network details');
  }),
  failure('UPSTREAM'),
);
assert.equal(calls, 1);

// The first token must arrive before the provider closes the connection. Aborting while
// waiting for the next event also cancels the provider's open stream.
const controller = new AbortController();
let cancelled = false;
const open = new ReadableStream({
  start(source) {
    source.enqueue(Buffer.from(delta('first')));
  },
  cancel() {
    cancelled = true;
  },
});
const iterator = streamModel({ ...options, fetchImpl: reply(open), signal: controller.signal });
assert.deepEqual(await iterator.next(), { value: 'first', done: false });
const next = iterator.next();
controller.abort(Error('private abort reason'));
await assert.rejects(next, failure('UPSTREAM'));
assert.ok(cancelled);
console.log('Model stream checked offline: UTF-8, SSE, completion, errors and cancellation');
