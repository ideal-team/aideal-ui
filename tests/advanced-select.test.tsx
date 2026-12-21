import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select, TreeSelect } from '../src';
const options = [
  { label: 'abc', value: '0', disabled: true },
  { label: 'abcd', value: 0 },
];
test('query never submits a value until explicitly choosing an enabled key', async () => {
  const u = userEvent.setup(),
    changed = vi.fn();
  render(<Select aria-label="店" showSearch allowClear options={options} onChange={changed} />);
  const start = screen.getByRole('button');
  await u.click(start);
  await u.keyboard('ab{Enter}');
  expect(changed).not.toHaveBeenCalled();
  await u.keyboard('{ArrowDown}{Enter}');
  expect(changed).toHaveBeenCalledExactlyOnceWith(0);
  expect(start).toHaveTextContent('abcd');
  expect(start).toHaveFocus();
  await u.click(screen.getByLabelText('清除'));
  expect(changed).toHaveBeenLastCalledWith(null);
});
test('controlled choice, Escape, reset and focus departure', async () => {
  const u = userEvent.setup();
  render(
    <form>
      <Select aria-label="店" value={null} options={options} />
      <button type="reset">复原</button>
    </form>,
  );
  const btn = screen.getByLabelText('店');
  await u.click(btn);
  await u.click(screen.getByText('abcd'));
  expect(btn).toHaveTextContent('请选择');
  await u.click(btn);
  await u.keyboard('{Escape}');
  expect(btn).toHaveFocus();
  await u.click(btn);
  await u.tab();
  expect(screen.queryByRole('listbox')).toBeNull();
});
test('searches paths and respects disabled ancestors', async () => {
  const u = userEvent.setup(),
    change = vi.fn();
  const tree = [
    {
      key: 1,
      title: '甲',
      disabled: true,
      children: [{ key: 2, title: '东站' }],
    },
    { key: 3, title: '乙', children: [{ key: 4, title: '东站' }] },
  ];
  render(<TreeSelect aria-label="配送" treeData={tree} showSearch onChange={change} />);
  await u.click(screen.getByRole('button'));
  await u.keyboard('东站{ArrowDown}{Enter}');
  expect(change).toHaveBeenCalledExactlyOnceWith(4);
  expect(screen.getByRole('button')).toHaveTextContent('乙 / 东站');
});
test('branches open by keyboard and return focus after selection', async () => {
  const u = userEvent.setup(),
    change = vi.fn();
  render(
    <TreeSelect
      aria-label="配送"
      treeData={[{ key: 1, title: '甲', children: [{ key: 2, title: '东站' }] }]}
      onChange={change}
    />,
  );
  const button = screen.getByRole('button');
  await u.click(button);
  await u.keyboard('{ArrowRight}{ArrowRight}{Enter}');
  expect(change).toHaveBeenCalledWith(2);
  expect(button).toHaveFocus();
});
