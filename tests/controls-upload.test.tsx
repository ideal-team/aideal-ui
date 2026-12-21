import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Upload, type UploadRequest } from '../src';
function harness() {
  const pending: Array<UploadRequest & { done: () => void; fail: () => void }> = [];
  const customRequest = (request: UploadRequest) =>
    new Promise<void>((done, fail) => pending.push({ ...request, done, fail }));
  return { pending, customRequest };
}
const a = new File(['a'], 'a.txt'),
  b = new File(['b'], 'b.txt');
test('caps active work and ignores late completion, progress, and errors', async () => {
  const { pending, customRequest } = harness(),
    u = userEvent.setup(),
    change = vi.fn();
  render(<Upload multiple customRequest={customRequest} concurrency={1} onChange={change} />);
  await u.upload(screen.getByLabelText('选择文件'), [a, b]);
  expect(pending).toHaveLength(1);
  await u.click(screen.getByLabelText('移除 a.txt'));
  expect(pending[0].signal.aborted).toBe(true);
  expect(pending[1].file).toBe(b);
  change.mockClear();
  await act(async () => {
    pending[0].onProgress(90);
    pending[0].done();
  });
  expect(change).not.toHaveBeenCalled();
  act(() => pending[1].onProgress(38));
  expect(screen.getByRole('progressbar')).toHaveAttribute('value', '38');
  await act(async () => pending[1].done());
  expect(screen.getByText('完成')).toBeVisible();
  expect(screen.queryByText('a.txt')).toBeNull();
});
test('retries with a fresh controller, resets, selects the same file and aborts on unmount', async () => {
  const { pending, customRequest } = harness(),
    u = userEvent.setup();
  const v = render(
    <form>
      <Upload customRequest={customRequest} />
      <button type="reset">重置</button>
    </form>,
  );
  const input = screen.getByLabelText('选择文件');
  await u.upload(input, a);
  await act(async () => pending[0].fail());
  await u.click(screen.getByText('重试'));
  expect(pending[1].signal).not.toBe(pending[0].signal);
  await u.click(screen.getByText('重置'));
  expect(pending[1].signal.aborted).toBe(true);
  await u.upload(input, a);
  expect(pending).toHaveLength(3);
  v.unmount();
  expect(pending[2].signal.aborted).toBe(true);
});
test('reports count and validation separately', async () => {
  const reject = vi.fn(),
    { pending, customRequest } = harness();
  render(
    <Upload
      multiple
      customRequest={customRequest}
      onReject={reject}
      maxCount={1}
      beforeUpload={(f) => f.name !== 'a.txt'}
    />,
  );
  await userEvent
    .setup()
    .upload(screen.getByLabelText('选择文件'), [a, b, new File(['3'], 'c.txt')]);
  expect(reject.mock.calls).toEqual([
    [a, 'validation'],
    [expect.any(File), 'limit'],
  ]);
  expect(pending[0].file).toBe(b);
});
