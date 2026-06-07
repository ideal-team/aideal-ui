import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sender, Attachments } from '../src/ai/Sender';

it('distinguishes composition, IME fallback, repeats and real sends', () => {
  const onSubmit = vi.fn();
  render(<Sender defaultValue="  文本 " onSubmit={onSubmit} />);
  const box = screen.getByRole('textbox');
  fireEvent.compositionStart(box);
  fireEvent.keyDown(box, { key: 'Enter' });
  fireEvent.compositionEnd(box);
  for (const mods of [
    { keyCode: 229 },
    { repeat: true },
    { isComposing: true },
    { shiftKey: true },
    { metaKey: true },
    { ctrlKey: true },
    { altKey: true },
  ]) {
    fireEvent.keyDown(box, { key: 'Enter', ...mods });
  }
  expect(onSubmit).not.toHaveBeenCalled();
  expect(fireEvent.keyDown(box, { key: 'Enter' })).toBe(false);
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith('  文本 ');
});

it('supports controlled text and parent veto, stops independently from sending', async () => {
  const onSubmit = vi.fn(),
    onChange = vi.fn(),
    onCancel = vi.fn();
  const props = { onSubmit, onChange, onCancel, value: 'old' };
  const { rerender } = render(<Sender {...props} onKeyDown={(e) => e.preventDefault()} />);
  const box = screen.getByRole('textbox');
  fireEvent.change(box, { target: { value: 'new' } });
  expect(onChange).toHaveBeenCalledWith('new');
  expect(box).toHaveValue('old');
  fireEvent.keyDown(box, { key: 'Enter' });
  rerender(<Sender {...props} loading />);
  fireEvent.keyDown(box, { key: 'Enter' });
  expect(box).toBeEnabled();
  await userEvent.setup().click(screen.getByRole('button', { name: '停止生成' }));
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSubmit).not.toHaveBeenCalled();
});

it('allows a multiline draft and does not submit an enclosing form', async () => {
  const user = userEvent.setup(),
    send = vi.fn(),
    submit = vi.fn();
  render(
    <form onSubmit={submit}>
      <Sender submitType="shiftEnter" onSubmit={send} />
    </form>,
  );
  expect(screen.getByRole('button')).toBeDisabled();
  await user.type(screen.getByRole('textbox'), 'a{Enter}b{Shift>}{Enter}{/Shift}');
  expect(send).toHaveBeenCalledExactlyOnceWith('a\nb');
  await user.click(screen.getByRole('button'));
  expect(send).toHaveBeenCalledTimes(2);
  expect(submit).not.toHaveBeenCalled();
});

it.each([{ readOnly: true }, { disabled: true }, { loading: true }, { defaultValue: '  ' }])(
  'blocks sends in %j',
  (props) => {
    const send = vi.fn();
    render(<Sender onSubmit={send} defaultValue="text" {...props} />);
    expect(screen.getByRole('button')).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(send).not.toHaveBeenCalled();
  },
);

it('accepts valid files in order, reports overflow, and allows re-picking the same file after removal', async () => {
  const user = userEvent.setup(),
    reject = vi.fn();
  function Picker() {
    const [items, setItems] = useState<File[]>([]);
    return (
      <Attachments
        maxBytes={2}
        maxCount={2}
        items={items}
        onChange={setItems}
        onReject={reject}
      />
    );
  }
  render(<Picker />);
  const input = screen.getByLabelText('添加附件');
  const a = new File(['aa'], 'a.txt'),
    b = new File(['bb'], 'b.txt'),
    big = new File(['xxx'], 'big.txt'),
    last = new File([], 'last.txt');
  await user.upload(input, [big, a, b, last]);
  expect(reject).toHaveBeenCalledWith([
    { file: big, reason: 'size' },
    { file: last, reason: 'count' },
  ]);
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  await user.click(screen.getByRole('button', { name: '移除 a.txt (1)' }));
  expect(screen.queryByText('a.txt')).not.toBeInTheDocument();
  await user.upload(input, a);
  expect(screen.getByRole('button', { name: '移除 a.txt (2)' })).toBeEnabled();
});

import { ConfigProvider } from '../src/theme';
it('inherits disabled and English labels but allows an explicit local override', () => {
  render(
    <ConfigProvider locale="en-US" disabled>
      <Sender defaultValue="copy" onSubmit={vi.fn()} />
      <Attachments disabled={false} items={[]} onChange={vi.fn()} />
    </ConfigProvider>,
  );
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled();
  expect(screen.getByLabelText('Add attachments')).toBeEnabled();
});
