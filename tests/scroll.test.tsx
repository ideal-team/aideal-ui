import { render, screen, fireEvent } from '@testing-library/react';
import { InfiniteScroll, ResizeObserver } from '../src';
test('one request at a time, abort on unmount', () => {
  const load = vi.fn((signal: AbortSignal) => new Promise<void>(() => {}));
  const view = render(<InfiniteScroll label="日志" hasMore loadMore={load} />);
  const list = screen.getByRole('region', { name: '日志' });
  Object.defineProperties(list, { scrollHeight: { value: 600 }, clientHeight: { value: 200 } });
  fireEvent.scroll(list, { target: { scrollTop: 300 } });
  expect(load).not.toHaveBeenCalled();
  fireEvent.scroll(list, { target: { scrollTop: 380 } });
  fireEvent.scroll(list);
  expect(load).toHaveBeenCalledOnce();
  view.unmount();
  expect(load.mock.calls[0][0].aborted).toBe(true);
});
test('failure does not cause a scroll retry loop', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce([]);
  render(<InfiniteScroll label="记录" loadMore={load} hasMore />);
  fireEvent.click(screen.getByRole('button'));
  const retry = await screen.findByText('加载失败，重试');
  fireEvent.scroll(screen.getByRole('region'));
  expect(load).toHaveBeenCalledOnce();
  fireEvent.click(retry);
  await screen.findByText('加载更多');
  expect(load).toHaveBeenCalledTimes(2);
});
test('disconnects size observation when disabled', () => {
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect = disconnect;
    },
  );
  try {
    const v = render(<ResizeObserver onResize={vi.fn()} />);
    v.rerender(<ResizeObserver disabled onResize={vi.fn()} />);
    expect(disconnect).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
