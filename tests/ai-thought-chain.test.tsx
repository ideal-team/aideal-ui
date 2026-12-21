import { render, screen, renderHook, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThoughtChain, type ThoughtChainItem } from '../src/ai/ThoughtChain';
import { useTextStream, type TextProducer } from '../src/ai/useTextStream';

const items: ThoughtChainItem[] = [
  { key: 'a', title: '读取文档', status: 'success', content: '共三篇' },
  { key: 'b', title: '生成报告', status: 'running' },
];

it('keeps expansion across reorders and only creates controls for expandable steps', async () => {
  const { rerender } = render(<ThoughtChain items={items} />);
  const button = screen.getByRole('button');
  expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('进行中');
  expect(button).toHaveAttribute('aria-controls', screen.getByText('共三篇').id);
  expect(screen.getByText('共三篇')).not.toBeVisible();
  await userEvent.setup().click(button);
  rerender(<ThoughtChain items={[...items].reverse()} />);
  expect(screen.getByText('共三篇')).toBeVisible();
});

it('keeps controlled expansion until confirmed', async () => {
  const onExpand = vi.fn();
  render(<ThoughtChain expandedKeys={['a']} onExpand={onExpand} items={items} />);
  await userEvent.setup().click(screen.getByRole('button'));
  expect(onExpand).toHaveBeenCalledWith([]);
  expect(screen.getByText('共三篇')).toBeVisible();
});

function deferred() {
  const requests: {
    signal: AbortSignal;
    append: (text: string) => void;
    finish: () => void;
    fail: () => void;
  }[] = [];
  const produce: TextProducer = (_, signal, append) =>
    new Promise((finish, fail) => requests.push({ signal, append, finish, fail }));
  return { requests, produce };
}

it('drops superseded deltas and errors, keeping the newer controller alive', async () => {
  const { requests, produce } = deferred();
  const { result } = renderHook(() => useTextStream(produce));
  act(() => {
    void result.current.start('old');
    void result.current.start('new');
  });
  expect(requests[0].signal.aborted).toBe(true);
  await act(async () => {
    requests[0].append('outdated');
    requests[0].fail();
  });
  expect(result.current.status).toBe('running');
  await act(async () => {
    requests[1].append('A');
    requests[1].append('B');
    requests[1].finish();
  });
  act(() => requests[1].append('late'));
  expect(result.current).toMatchObject({ text: 'AB', status: 'success', requestId: 2 });
});

it('retains partial results on cancellation, ignores late completion, and aborts on unmount', async () => {
  const { requests, produce } = deferred();
  const { result, unmount } = renderHook(() => useTextStream(produce));
  act(() => {
    void result.current.start('one');
    requests[0].append('part');
    result.current.cancel();
  });
  expect(requests[0].signal.aborted).toBe(true);
  await act(async () => {
    requests[0].append('late');
    requests[0].finish();
  });
  expect(result.current).toMatchObject({ text: 'part', status: 'cancelled' });
  act(() => {
    void result.current.start('two');
  });
  unmount();
  expect(requests[1].signal.aborted).toBe(true);
});

it('reports a rejected producer and lets the application retry', async () => {
  const { requests, produce } = deferred();
  const { result } = renderHook(() => useTextStream(produce));
  await act(async () => {
    void result.current.start('one');
    requests[0].fail();
  });
  expect(result.current.status).toBe('error');
  await act(async () => {
    void result.current.start('two');
    requests[1].finish();
  });
  expect(result.current.status).toBe('success');
});
