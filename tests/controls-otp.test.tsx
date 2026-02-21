import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputOTP } from '../src';
describe('InputOTP', () => {
  it('preserves leading zeroes and emits one full code after formatted paste', async () => {
    const user = userEvent.setup(),
      complete = vi.fn(),
      change = vi.fn();
    render(<InputOTP aria-label="验证码" onChange={change} onComplete={complete} required />);
    const input = screen.getByRole('textbox', { name: '验证码' });
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    await user.click(input);
    await user.paste('00-12 35');
    expect(input).toHaveValue('001235');
    expect(input).toBeValid();
    expect(complete).toHaveBeenCalledExactlyOnceWith('001235');
    await user.keyboard('{Backspace}');
    expect(change).toHaveBeenLastCalledWith('00123');
    expect(input).toBeInvalid();
  });
  it('replaces only selected characters, preserving the suffix and caret', async () => {
    const user = userEvent.setup();
    render(<InputOTP defaultValue="123456" mask aria-label="确认码" />);
    const input = screen.getByLabelText<HTMLInputElement>('确认码');
    expect(input.type).toBe('password');
    await user.click(input);
    input.setSelectionRange(1, 3);
    await user.paste('98 7');
    expect(input.value).toBe('198456');
    expect(input.selectionStart).toBe(3);
  });
  it('ignores invalid paste and respects a controlled parent', async () => {
    const user = userEvent.setup(),
      complete = vi.fn();
    render(<InputOTP length={3} value="01" onComplete={complete} />);
    await user.click(screen.getByRole('textbox'));
    await user.paste('abc');
    await user.keyboard('2');
    expect(complete).toHaveBeenCalledExactlyOnceWith('012');
    expect(screen.getByRole('textbox')).toHaveValue('01');
  });
});
