import { render, screen, act } from '@testing-library/react';
import { ErrorBoundary, Transition } from '../src';
test('a reopened subtree cancels prior disposal', () => {
  vi.useFakeTimers();
  try {
    const left = vi.fn();
    const view = (open: boolean) => (
      <Transition open={open} duration={100} afterLeave={left}>
        内容
      </Transition>
    );
    const v = render(view(true));
    v.rerender(view(false));
    expect(screen.getByText('内容')).toHaveAttribute('inert');
    v.rerender(view(true));
    act(() => {
      vi.advanceTimersByTime(110);
    });
    expect(left).not.toHaveBeenCalled();
    v.rerender(view(false));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(left).toHaveBeenCalledOnce();
    expect(screen.queryByText('内容')).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
test('failure stays isolated until identity changes', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const report = vi.fn();
  function Child({ good }: { good: boolean }) {
    if (!good) throw Error('broken');
    return <p>正常</p>;
  }
  const page = (id: number, good: boolean) => (
    <ErrorBoundary resetKey={id} onError={report} fallback={() => '异常'}>
      <Child good={good} />
    </ErrorBoundary>
  );
  const v = render(page(1, false));
  expect(report).toHaveBeenCalledOnce();
  v.rerender(page(1, true));
  expect(screen.getByText('异常')).toBeVisible();
  v.rerender(page(2, true));
  expect(screen.getByText('正常')).toBeVisible();
});
