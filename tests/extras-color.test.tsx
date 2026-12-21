import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorPicker, ConfigProvider } from '../src';
it('keeps temporary invalid strings out of FormData and restores the theme default', async () => {
  const u = userEvent.setup(),
    change = vi.fn();
  const { container } = render(
    <form>
      <ConfigProvider tokens={{ primary: '#AABBcc' }}>
        <ColorPicker name="theme" onChange={change} />
      </ConfigProvider>
    </form>,
  );
  const form = container.querySelector('form')!,
    text = screen.getByRole('textbox');
  await u.clear(text);
  await u.type(text, '#2');
  expect(text).toBeInvalid();
  expect(Object.fromEntries(new FormData(form))).toEqual({ theme: '#aabbcc' });
  await u.keyboard('{Escape}');
  expect(text).toHaveValue('#aabbcc');
  await u.clear(text);
  await u.type(text, '#CC1122{Enter}');
  expect(change).toHaveBeenCalledWith('#cc1122');
  expect(new FormData(form).get('theme')).toBe('#cc1122');
  await act(async () => form.reset());
  expect(text).toHaveValue('#aabbcc');
});
it('deduplicates presets and enforces parent ownership', async () => {
  const u = userEvent.setup(),
    change = vi.fn();
  render(<ColorPicker value="#ffffff" presets={['#AABBCc', '#aabbcc']} onChange={change} />);
  const button = screen.getByRole('button', { name: '#aabbcc' });
  await u.click(button);
  expect(change).toHaveBeenCalledWith('#aabbcc');
  expect(button).toHaveAttribute('aria-pressed', 'false');
});
it('uses the native color input when text is hidden', () => {
  render(<ColorPicker showText={false} />);
  fireEvent.change(screen.getByLabelText('颜色'), { target: { value: '#000123' } });
  expect(screen.getByLabelText('颜色')).toHaveValue('#000123');
  expect(screen.queryByRole('textbox')).toBeNull();
});
it('discards a stale draft if a parent replaces its base color', () => {
  const v = render(<ColorPicker value="#000000" />);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '#BAD' } });
  v.rerender(<ColorPicker value="#ffffff" />);
  v.rerender(<ColorPicker value="#000000" />);
  expect(screen.getByRole('textbox')).toHaveValue('#000000');
});
