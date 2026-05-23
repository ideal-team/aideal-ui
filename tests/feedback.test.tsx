import { fireEvent, screen, render, act } from '@testing-library/react';
import { App, Spin, Result } from '../src';
function Demo() {
  const { message, notification } = App.useApp();
  return (
    <>
      <button onClick={() => message('提交中', { key: 'n', duration: 1 })}>发送</button>
      <button onClick={() => notification({ message: '提交失败', type: 'error', key: 'n' })}>
        失败
      </button>
    </>
  );
}
afterEach(() => vi.useRealTimers());
test('a superseded timer cannot delete a replacement', () => {
  vi.useFakeTimers();
  render(
    <App>
      <Demo />
    </App>,
  );
  fireEvent.click(screen.getByText('发送'));
  fireEvent.click(screen.getByText('失败'));
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(screen.getByRole('alert')).toHaveTextContent('提交失败');
  expect(screen.queryByText('提交中')).toBeNull();
  fireEvent.click(screen.getByLabelText('关闭'));
  expect(screen.queryByRole('alert')).toBeNull();
});
test('focus stops dismissal, blur restarts duration', () => {
  vi.useFakeTimers();
  render(
    <App>
      <Demo />
    </App>,
  );
  fireEvent.click(screen.getByText('发送'));
  fireEvent.focus(screen.getByLabelText('关闭'));
  act(() => {
    vi.advanceTimersByTime(2500);
  });
  fireEvent.blur(screen.getByLabelText('关闭'));
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(screen.queryByRole('status')).toBeNull();
});
test('result survives loading', () => {
  render(
    <Spin>
      <Result title="无权限" status={403} />
    </Spin>,
  );
  expect(screen.getByRole('heading')).toHaveTextContent('403 无权限');
  expect(screen.getByRole('status')).toBeVisible();
});
