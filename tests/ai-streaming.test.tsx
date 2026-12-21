import { render, screen, act } from '@testing-library/react';
import { StreamingText } from '../src/ai/StreamingText';
import { createSSEParser } from '../src/ai/sse';

const encode = (s: string) => new TextEncoder().encode(s);

it('decodes every two-way byte split and one-byte feeds identically', () => {
  const bytes = encode(
    '\ufeff: ping\r\nid: 4\r\nevent: token\r\ndata: 你🙂\r\ndata:  好\r\n\r\nid: bad\0id\ndata\n\nid:\rdata: x\r\r',
  );
  const expected = [
    { event: 'token', data: '你🙂\n 好', id: '4' },
    { event: 'message', data: '', id: '4' },
    { event: 'message', data: 'x', id: '' },
  ];
  for (let i = 0; i <= bytes.length; i++) {
    const parser = createSSEParser();
    expect([
      ...parser.push(bytes.slice(0, i)),
      ...parser.push(bytes.slice(i)),
      ...parser.end(),
    ]).toEqual(expected);
  }
  const tiny = createSSEParser();
  expect([
    ...Array.from(bytes).flatMap((b) => tiny.push(new Uint8Array([b]))),
    ...tiny.end(),
  ]).toEqual(expected);
});

it('never dispatches a truncated frame, retains explicit empty data, and closes once', () => {
  const parser = createSSEParser();
  expect(parser.push(encode('event: a\n\nunknown: v\n\ndata:\n\ndata: incomplete\n'))).toEqual([
    { event: 'message', data: '', id: '' },
  ]);
  expect(parser.end()).toEqual([]);
  expect(() => parser.end()).toThrow(/closed/);
  expect(() => parser.push(encode(''))).toThrow(/closed/);
});

it('caps incomplete lines and multi-line records, recovers only with a new parser', () => {
  expect(() => createSSEParser(NaN)).toThrow(RangeError);
  const a = createSSEParser(8);
  expect(a.push(encode('data:x\n\ndata:y\n\n'))).toHaveLength(2);
  a.push(encode('data:123'));
  expect(() => a.push(encode('4'))).toThrow(RangeError);
  expect(() => a.push(encode('more'))).toThrow(/closed/);
  const b = createSSEParser(8);
  expect(() => b.push(encode(':\n:\n:\n:\n:'))).toThrow(RangeError);
});

afterEach(() => vi.useRealTimers());
it('samples the latest text without restarting the clock on every update and flushes immediately on completion', () => {
  vi.useFakeTimers();
  const { rerender } = render(<StreamingText text="a" streaming interval={20} />);
  rerender(<StreamingText text="ab" streaming interval={20} />);
  act(() => vi.advanceTimersByTime(15));
  rerender(<StreamingText text="abc" streaming interval={20} />);
  expect(screen.getByText('a')).toHaveAttribute('aria-busy', 'true');
  act(() => vi.advanceTimersByTime(5));
  expect(screen.getByText('abc')).toBeInTheDocument();
  rerender(<StreamingText text="abcd" streaming interval={20} />);
  rerender(<StreamingText text="abcde" />);
  expect(screen.getByText('abcde')).toHaveAttribute('aria-busy', 'false');
  expect(vi.getTimerCount()).toBe(0);
});

it('cleans up when leaving a thread or disabling batching', () => {
  vi.useFakeTimers();
  const { rerender, unmount } = render(<StreamingText text="old" streaming />);
  rerender(<StreamingText text="updated" streaming />);
  rerender(<StreamingText key="new" text="next" streaming />);
  expect(screen.getByText('next')).toBeInTheDocument();
  expect(vi.getTimerCount()).toBe(0);
  rerender(<StreamingText key="new" text="即时" streaming interval={0} />);
  expect(screen.getByText('即时')).toBeInTheDocument();
  rerender(<StreamingText key="new" text="消息" streaming />);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
