class ModelError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// A network chunk can end inside a UTF-8 character, a JSON value or the blank line
// separating two events. Decode first, then split complete SSE records.
async function* events(body, signal) {
  const decoder = new TextDecoderStream('utf-8', { fatal: true });
  let pending = '';
  for await (const chunk of body.pipeThrough(decoder, { signal })) {
    const records = (pending + chunk).split(/\r?\n\r?\n/);
    pending = records.pop();
    if (pending.length > 1024 * 1024) throw new ModelError('UPSTREAM');
    yield* records;
  }
  if (pending.trim()) yield pending;
}

export async function* streamModel({
  baseUrl,
  apiKey,
  model,
  messages,
  maxTokens = 2048,
  signal,
  fetchImpl = fetch,
}) {
  try {
    signal?.throwIfAborted();
    const response = await fetchImpl(baseUrl.replace(/\/+$/, '') + '/chat/completions', {
      method: 'POST',
      redirect: 'error',
      signal,
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        temperature: 0.1,
        max_tokens: maxTokens,
      }),
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      if (response.status === 401 || response.status === 403) throw new ModelError('AUTH');
      if (response.status === 429) throw new ModelError('RATE_LIMIT');
      throw new ModelError('UPSTREAM');
    }
    if (!response.body) throw new ModelError('EMPTY');

    let hasText = false;
    for await (const event of events(response.body, signal)) {
      signal?.throwIfAborted();
      const data = event
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n')
        .trim();
      if (!data) continue;
      if (data === '[DONE]') {
        if (!hasText) throw new ModelError('EMPTY');
        return;
      }
      const packet = JSON.parse(data);
      if (packet.error || !Array.isArray(packet.choices)) throw new ModelError('UPSTREAM');
      const choice = packet.choices[0];
      const text = choice?.delta?.content;
      if (typeof text === 'string' && text) {
        if (text.trim()) hasText = true;
        yield text;
      }
      const reason = choice?.finish_reason;
      if (reason === 'length') throw new ModelError('TRUNCATED');
      if (reason && reason !== 'stop') throw new ModelError('UPSTREAM');
      if (reason === 'stop') {
        if (!hasText) throw new ModelError('EMPTY');
        return;
      }
    }
    throw new ModelError(hasText ? 'TRUNCATED' : 'EMPTY');
  } catch (error) {
    // Network and JSON parser exceptions can contain headers or provider response text.
    if (error instanceof ModelError) throw error;
    throw new ModelError('UPSTREAM');
  }
}
