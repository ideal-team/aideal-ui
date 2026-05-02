import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Menu, Collapse } from '../src/navigation/Menu';
const menu = [
  {
    key: 'root',
    label: '订单',
    children: [
      {
        key: 'refund',
        label: '退款',
        children: [
          { key: 'pending', label: '待审核' },
          { key: 'records', label: '历史', href: '/history' },
          { key: 'blocked', label: '禁用', href: '/blocked', disabled: true },
          { key: 'broken', label: '异常', href: 'javascript:void(0)' },
        ],
      },
    ],
  },
];
it('keeps current page independent of the open path and closes the innermost branch first', async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  render(<Menu items={menu} onSelect={select} defaultOpenKeys={['root', 'refund']} />);
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/history');
  await user.click(screen.getByText('待审核'));
  expect(select).toHaveBeenCalledWith({ key: 'pending', selectedKeys: ['pending'] });
  await user.keyboard('{Escape}');
  expect(screen.getByText('退款')).toHaveFocus();
  expect(screen.getByText('订单')).toHaveAttribute('aria-expanded', 'true');
  expect(screen.queryByRole('link')).toBeNull();
  await user.keyboard('{Escape}');
  expect(screen.getByText('订单')).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.click(screen.getByText('退款'));
  expect(screen.getByText('待审核')).toHaveAttribute('aria-current', 'page');
});
it('keeps controlled expansion and selection when the host refuses', async () => {
  const u = userEvent.setup();
  const next = vi.fn();
  render(
    <Menu
      items={menu}
      openKeys={['root', 'refund']}
      onOpenChange={next}
      selectedKeys={['records']}
    />,
  );
  await u.click(screen.getByText('订单'));
  expect(next).toHaveBeenCalledWith(['refund']);
  await u.click(screen.getByText('待审核'));
  expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
});
const panels = [
  { key: 'a', label: '客户', children: <input aria-label="备注" /> },
  { key: 'b', label: '订单', children: '详情' },
];
it('persists edits in an accordion and can deliberately reset them', async () => {
  const u = userEvent.setup();
  const next = vi.fn();
  const v = render(<Collapse accordion items={panels} defaultActiveKey="a" onChange={next} />);
  await u.type(screen.getByRole('textbox'), '好');
  await u.click(screen.getByText('订单'));
  expect(next).toHaveBeenCalledWith(['b']);
  expect(screen.queryByRole('textbox')).toBeNull();
  await u.click(screen.getByText('客户'));
  expect(screen.getByRole('textbox')).toHaveValue('好');
  v.rerender(<Collapse accordion items={panels} destroyOnHidden />);
  await u.click(screen.getByText('客户'));
  expect(screen.queryByLabelText('备注')).toBeNull();
  expect(
    document.getElementById(screen.getByText('客户').getAttribute('aria-controls')!),
  ).toBeInTheDocument();
  await u.click(screen.getByText('客户'));
  expect(screen.getByRole('textbox')).toHaveValue('');
});
it('does not submit a surrounding form when toggled', async () => {
  const submit = vi.fn((e) => e.preventDefault());
  render(
    <form onSubmit={submit}>
      <Collapse items={panels} activeKey={[]} />
    </form>,
  );
  await userEvent.setup().click(screen.getByText('客户'));
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByText('客户')).toHaveAttribute('aria-expanded', 'false');
});
