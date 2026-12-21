import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Transfer } from '../src';
const items = [
  { key: 0, title: '东门' },
  { key: '0', title: '西站' },
  { key: 2, title: '东站', disabled: true },
];
test('search scopes moves and select-all, hidden selection survives', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(<Transfer showSearch dataSource={items} defaultTargetKeys={[99]} onChange={change} />);
  const left = within(screen.getByRole('group', { name: '可选' }));
  await user.click(left.getByText('西站'));
  expect(left.getByRole('checkbox', { name: /全选/ })).toBePartiallyChecked();
  const query = left.getByRole('textbox');
  await user.type(query, '东');
  await user.click(left.getByRole('checkbox', { name: /全选/ }));
  await user.click(screen.getByText(/移至已分配/));
  expect(change).toHaveBeenCalledWith([99, 0], 'right', [0]);
  await user.clear(query);
  expect(left.getByRole('checkbox', { name: '西站' })).toBeChecked();
  expect(left.getByRole('checkbox', { name: '东站' })).toBeDisabled();
});
test('parent can reject a proposed move', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(<Transfer dataSource={items} selectedKeys={[0]} targetKeys={[]} onChange={change} />);
  await user.click(screen.getByText(/移至已分配/));
  expect(change).toHaveBeenCalledExactlyOnceWith([0], 'right', [0]);
  expect(screen.getByRole('group', { name: '可选' })).toContainElement(screen.getByText('东门'));
});
test('reverse a move, then restore initial target and checkmarks on reset', async () => {
  const u = userEvent.setup(),
    change = vi.fn();
  render(
    <form>
      <Transfer
        dataSource={items}
        defaultTargetKeys={['0', 0]}
        defaultSelectedKeys={['0']}
        onChange={change}
      />
      <button type="reset">重置</button>
    </form>,
  );
  await u.click(screen.getByText(/移至可选/));
  expect(change).toHaveBeenCalledWith([0], 'left', ['0']);
  await u.click(screen.getByText('重置'));
  expect(
    within(screen.getByRole('group', { name: '已分配' })).getByLabelText('西站'),
  ).toBeChecked();
});
