import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Breadcrumb, Steps } from '../src/navigation/Steps';

const items = [
  { key: 'a', title: '地址' },
  { key: 'b', title: '配送' },
  { key: 'c', title: '确认', disabled: true },
];

it('preserves route text, only links valid ancestors and hides decorative separators', () => {
  const { rerender } = render(
    <Breadcrumb
      items={[
        { key: 'top', title: '首页', href: '/' },
        { key: 'bad', title: '分类', href: 'java\nscript:alert(0)' },
        { key: 'here', title: '当前', href: '/here' },
      ]}
    />,
  );
  expect(screen.getByRole('navigation')).toHaveAccessibleName('面包屑');
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/');
  expect(screen.getByText('当前')).toHaveAttribute('aria-current', 'page');
  for (const sep of screen.getAllByText('/')) expect(sep).toHaveAttribute('aria-hidden', 'true');
  rerender(<Breadcrumb items={[]} />);
  expect(screen.queryByRole('navigation')).toBeNull();
});

it('distinguishes the current step from individual status and supports a terminal state', () => {
  const { rerender } = render(
    <Steps items={[{ ...items[0], status: 'error' }, ...items.slice(1)]} current={1} />,
  );
  expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('配送');
  expect(screen.getByText('出错')).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull();
  rerender(<Steps items={items} current={3} />);
  expect(screen.queryByRole('listitem', { current: 'step' })).toBeNull();
  expect(screen.getAllByText('已完成')).toHaveLength(3);
});

it('reports the requested index once and waits for owner confirmation', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(<Steps current={1} status="error" items={items} onChange={change} />);
  await user.click(screen.getByRole('button', { name: /确认/ }));
  await user.click(screen.getByRole('button', { name: /配送/ }));
  await user.click(screen.getByRole('button', { name: /地址/ }));
  expect(change).toHaveBeenCalledExactlyOnceWith(0);
  expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('出错');
});
