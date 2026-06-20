export interface SSEMessage {
  event: string;
  data: string;
  id: string;
}

/** One decoder per UTF-8 stream. Handles data/event/id, with no network or reconnect behavior. */
export function createSSEParser(maxEventChars = 256 * 1024) {
  if (!Number.isSafeInteger(maxEventChars) || maxEventChars < 1)
    throw new RangeError('Expected a positive event size');
  const decoder = new TextDecoder();
  let closed = false;
  let afterCR = false;
  let id = '';
  let event = '';
  let size = 0;
  const line: string[] = [];
  const data: string[] = [];

  function finishLine(result: SSEMessage[]) {
    const text = line.join('');
    line.length = 0;
    if (text === '') {
      if (data.length) result.push({ id, event: event || 'message', data: data.join('\n') });
      size = 0;
      data.length = 0;
      event = '';
      return;
    }
    if (text[0] === ':') return;
    const colon = text.indexOf(':');
    const name = colon === -1 ? text : text.slice(0, colon);
    const raw = colon === -1 ? '' : text.slice(colon + 1);
    const value = raw.startsWith(' ') ? raw.slice(1) : raw;
    if (name === 'data') data.push(value);
    else if (name === 'event') event = value;
    else if (name === 'id' && !value.includes('\0')) id = value;
  }

  function feed(text: string) {
    const result: SSEMessage[] = [];
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (afterCR) {
        afterCR = false;
        if (ch === '\n') {
          start = i + 1;
          continue;
        }
      }
      if (++size > maxEventChars) {
        closed = true;
        line.length = data.length = 0;
        throw new RangeError('SSE event size exceeded');
      }
      if (ch === '\n' || ch === '\r') {
        if (i > start) line.push(text.slice(start, i));
        finishLine(result);
        afterCR = ch === '\r';
        start = i + 1;
      }
    }
    if (start < text.length) line.push(text.slice(start));
    return result;
  }

  return {
    push(bytes: Uint8Array): SSEMessage[] {
      if (closed) throw new Error('SSE parser is closed');
      return feed(decoder.decode(bytes, { stream: true }));
    },
    end(): SSEMessage[] {
      if (closed) throw new Error('SSE parser is closed');
      closed = true;
      const result = feed(decoder.decode());
      line.length = data.length = 0;
      return result;
    },
  };
}
