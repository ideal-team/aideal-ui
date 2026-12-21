import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputNumber } from '../src';

describe('InputNumber', () => {
  it('keeps partial text and only commits on blur or Enter', async () => {
    const user = userEvent.setup(),
      change = vi.fn();
    render(<InputNumber aria-label="额度" onChange={change} precision={2} />);
    const node = screen.getByRole('spinbutton');
    await user.type(node, '-1.');
    expect(change).not.toHaveBeenCalled();
    expect((node as HTMLInputElement).value).toBe('-1.');
    await user.keyboard('246{Enter}');
    expect(change).toHaveBeenCalledExactlyOnceWith(-1.25);
    await user.clear(node);
    await user.tab();
    expect(change).toHaveBeenLastCalledWith(null);
  });
  it('discards invalid drafts, bounds steps and honors controlled rejection', async () => {
    const user = userEvent.setup(),
      change = vi.fn();
    render(<InputNumber value={0.2} max={0.3} step={0.1} onChange={change} />);
    const node = screen.getByRole<HTMLInputElement>('spinbutton');
    fireEvent.change(node, { target: { value: '1e' } });
    fireEvent.blur(node);
    expect(node.value).toBe('0.2');
    await user.click(screen.getByRole('button', { name: '增加' }));
    expect(change).toHaveBeenCalledExactlyOnceWith(0.3);
    expect(node.value).toBe('0.2');
  });
  it('steps from draft, rolls back on Escape and resets to initial value', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="数量">
        <InputNumber defaultValue={1} min={0} />
      </form>,
    );
    const node = screen.getByRole<HTMLInputElement>('spinbutton');
    await user.clear(node);
    await user.keyboard('2{ArrowUp}4{Escape}');
    expect(node.value).toBe('3');
    await act(async () => screen.getByRole<HTMLFormElement>('form').reset());
    expect(node.value).toBe('1');
  });
});
