import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NativeSelect } from '../src';
const opts = [
  { value: 1, label: '门店', formValue: 'shop:1' },
  { value: '1', label: '网店', formValue: 'web:1' },
  { value: '0', label: '停用', disabled: true },
];
test('retains typed selection while posting an unambiguous string', async () => {
  const u = userEvent.setup(),
    onChange = vi.fn();
  const { container } = render(
    <form>
      <NativeSelect name="store" options={opts} onChange={onChange} allowClear required />
    </form>,
  );
  const select = screen.getByRole('combobox');
  expect(select).toBeInvalid();
  await u.selectOptions(select, 'shop:1');
  await u.selectOptions(select, 'web:1');
  await u.selectOptions(select, '0');
  expect(onChange.mock.calls).toEqual([[1], ['1']]);
  expect(new FormData(container.querySelector('form')!).get('store')).toBe('web:1');
  await u.selectOptions(select, '');
  expect(onChange).toHaveBeenLastCalledWith(null);
  expect(select).toBeInvalid();
});
test('missing value falls back to placeholder and returns when options reload', () => {
  const v = render(<NativeSelect<string | number> options={opts} value={1} />);
  const select = screen.getByRole('combobox');
  v.rerender(<NativeSelect<string | number> options={opts.slice(1)} value={1} />);
  expect(select).toHaveValue('');
  v.rerender(<NativeSelect<string | number> options={[...opts].reverse()} value={1} />);
  expect(select).toHaveValue('shop:1');
});
test('form reset returns to captured default', async () => {
  const u = userEvent.setup();
  render(
    <form>
      <NativeSelect<string | number> options={opts} defaultValue={1} />
      <button type="reset">重置</button>
    </form>,
  );
  const select = screen.getByRole('combobox');
  await u.selectOptions(select, 'web:1');
  await u.click(screen.getByText('重置'));
  expect(select).toHaveValue('shop:1');
});
test('rejects ambiguous serialization', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(() =>
    render(
      <NativeSelect options={opts.slice(0, 2).map(({ value, label }) => ({ value, label }))} />,
    ),
  ).toThrow(/unique/);
});
