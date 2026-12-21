import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { floatingPosition, Tooltip, Dropdown, Popconfirm } from '../src';
test('flips bottom to top before clamping horizontally', () => {
  expect(
    floatingPosition(new DOMRect(170, 90, 20, 10), new DOMRect(0, 0, 90, 40), 200, 100, 'bottom'),
  ).toEqual({ left: 102, top: 42 });
});
test('describes a keyboard trigger and dismisses with Esc', async () => {
  const u = userEvent.setup();
  render(<Tooltip title="已过期">帮助</Tooltip>);
  await u.tab();
  expect(screen.getByRole('button')).toHaveAccessibleDescription('已过期');
  await u.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
});
test('click away, confirm once and ignore disabled actions', async () => {
  const u = userEvent.setup(),
    confirm = vi.fn();
  render(
    <>
      <Popconfirm title="继续吗" onConfirm={confirm}>
        删除
      </Popconfirm>
      <Dropdown items={[{ key: 'a', label: '禁用', disabled: true }]} onSelect={confirm}>
        更多
      </Dropdown>
    </>,
  );
  await u.click(screen.getByText('更多'));
  await u.click(screen.getByText('禁用'));
  expect(confirm).not.toHaveBeenCalled();
  await u.click(screen.getByText('删除'));
  expect(screen.queryByText('禁用')).toBeNull();
  await u.click(screen.getByText('确认'));
  expect(confirm).toHaveBeenCalledOnce();
  expect(screen.queryByText('继续吗')).toBeNull();
});
