import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Slider } from '../src';
test('previews continuously but commits once on pointer release', () => {
  const preview = vi.fn(),
    commit = vi.fn();
  render(
    <Slider
      min={-1}
      max={1}
      step={0.1}
      onChange={preview}
      onChangeComplete={commit}
      formatValue={(v) => v + '元'}
    />,
  );
  const node = screen.getByRole('slider');
  fireEvent.pointerDown(node);
  for (const value of ['0.1', '0.3']) fireEvent.input(node, { target: { value } });
  expect(preview.mock.calls).toEqual([[0.1], [0.3]]);
  expect(node).toHaveAttribute('aria-valuetext', '0.3元');
  expect(commit).not.toHaveBeenCalled();
  fireEvent.pointerUp(node);
  fireEvent.blur(node);
  expect(commit).toHaveBeenCalledExactlyOnceWith(0.3);
});
test('cancel discards pending work, key release keeps controlled parent in charge', () => {
  const commit = vi.fn();
  render(<Slider value={14} onChangeComplete={commit} />);
  const node = screen.getByRole('slider');
  fireEvent.input(node, { target: { value: '15' } });
  fireEvent.pointerCancel(node);
  fireEvent.blur(node);
  expect(commit).not.toHaveBeenCalled();
  fireEvent.input(node, { target: { value: '16' } });
  fireEvent.keyUp(node, { key: 'ArrowRight' });
  expect(commit).toHaveBeenCalledExactlyOnceWith(16);
  expect(node).toHaveValue('14');
});
test('resets the pending interaction and aligns to the last valid step', async () => {
  render(
    <form>
      <Slider min={1} max={10} step={4} defaultValue={10} />
      <button type="reset">重置</button>
    </form>,
  );
  const node = screen.getByRole('slider');
  expect(node).toHaveValue('9');
  fireEvent.input(node, { target: { value: '5' } });
  await userEvent.setup().click(screen.getByText('重置'));
  expect(node).toHaveValue('9');
});
