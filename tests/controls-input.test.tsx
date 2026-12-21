import * as React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input, TextArea } from '../src';

describe('Input and TextArea', () => {
  it('renders composition edits but ignores IME Enter, repeated and cancelled keys', () => {
    const submit = vi.fn();
    const change = vi.fn();
    render(
      <Input
        aria-label="收件人"
        onValueChange={change}
        onPressEnter={submit}
        onKeyDown={(event) => {
          if (event.shiftKey) event.preventDefault();
        }}
      />,
    );
    const node = screen.getByRole('textbox');
    const enter = { key: 'Enter' };
    fireEvent.compositionStart(node);
    fireEvent.change(node, { target: { value: 'li' } });
    fireEvent.keyDown(node, enter);
    fireEvent.compositionEnd(node);
    fireEvent.change(node, { target: { value: '李' } });
    fireEvent.keyDown(node, { ...enter, keyCode: 229 });
    fireEvent.keyDown(node, { ...enter, isComposing: true });
    fireEvent.keyDown(node, { ...enter, repeat: true });
    fireEvent.keyDown(node, { ...enter, shiftKey: true });
    expect(submit).not.toHaveBeenCalled();
    expect(change.mock.calls).toEqual([['li'], ['李']]);
    fireEvent.keyDown(node, enter);
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('keeps focus and node identity when adding a prefix or clearing, with an accessible UTF-16 count', async () => {
    const user = userEvent.setup();
    const ref = React.createRef<HTMLInputElement>();
    const onClear = vi.fn();
    const demo = (prefix?: string) => (
      <Input
        ref={ref}
        aria-label="姓名"
        prefix={prefix}
        clearLabel="清空姓名"
        allowClear
        defaultValue="林😀"
        maxLength={8}
        showCount
        onClear={onClear}
      />
    );
    const { rerender } = render(demo());
    const node = ref.current!;
    node.focus();
    rerender(demo('姓'));
    expect(ref.current).toBe(node);
    expect(node).toHaveFocus();
    expect(node).toHaveAccessibleDescription('3 / 8');
    await user.click(screen.getByRole('button', { name: '清空姓名' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(node).toHaveFocus();
    expect(node).toHaveValue('');
  });

  it('routes clear through value change, and lets a controlled parent reject it', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const native = vi.fn();
    const { rerender } = render(
      <Input.TextArea allowClear value="A" onChange={native} onValueChange={change} />,
    );
    await user.click(screen.getByRole('button', { name: '清空' }));
    expect(change).toHaveBeenCalledExactlyOnceWith('');
    expect(native).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('A');
    rerender(<Input.TextArea allowClear readOnly value="A" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('accepts newlines, exposes native refs, and silently restores form defaults', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const ref = React.createRef<HTMLTextAreaElement>();
    render(
      <form aria-label="留言">
        <TextArea
          autoSize
          ref={ref}
          name="body"
          defaultValue="a"
          status="error"
          onChange={change}
        />
      </form>,
    );
    expect(ref.current).toBeInvalid();
    await user.type(ref.current!, '{Enter}b');
    expect(ref.current).toHaveValue('a\nb');
    const calls = change.mock.calls.length;
    await act(async () => screen.getByRole<HTMLFormElement>('form').reset());
    expect(ref.current).toHaveValue('a');
    expect(change).toHaveBeenCalledTimes(calls);
  });

  it('bounds auto height, enables overflow, and cleans up when sizing is disabled', () => {
    const { rerender } = render(<TextArea defaultValue="x" />);
    const field = screen.getByRole<HTMLTextAreaElement>('textbox');
    field.style.lineHeight = '20px';
    vi.spyOn(field, 'getBoundingClientRect').mockReturnValue({
      ...field.getBoundingClientRect(),
      width: 200,
    });
    Object.defineProperty(field, 'scrollHeight', { value: 91 });
    rerender(<TextArea autoSize={{ minRows: 2, maxRows: 4 }} />);
    expect(field.style.height).toBe('80px');
    expect(field.style.overflowY).toBe('auto');
    rerender(<TextArea />);
    expect(field.style.height).toBe('');
    expect(field.style.overflowY).toBe('');
  });
});
