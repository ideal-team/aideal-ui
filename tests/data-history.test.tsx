import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { List, Timeline } from '../src';
const props = {
  dataSource: [11, 22, 33],
  rowKey: (id: number) => id,
  renderItem: (id: number, i: number) => i + '-' + id,
};

it('renders absolute indices across pages', async () => {
  const user = userEvent.setup();
  render(<List {...props} pagination={{ defaultPageSize: 2 }} />);
  await user.click(screen.getByRole('button', { name: '下一页' }));
  expect(screen.getByRole('listitem')).toHaveTextContent('2-33');
});
it('retains existing content while loading, prevents competing modes', () => {
  render(<List {...props} loading />);
  expect(screen.getByRole('list')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByRole('status')).toHaveTextContent('加载中');
  expect(() => renderToStaticMarkup(<List {...props} pagination={{}} loadMore="更多" />)).toThrow(
    'either',
  );
});
it('reverses the rendered order including pending, preserves the source array and zero label', () => {
  const items = Object.freeze([
    { key: 0, label: 0, children: '下单' },
    { key: 1, children: '支付' },
  ]);
  const { rerender } = render(<Timeline items={items} reverse pending="发货中" />);
  expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('发货中');
  expect(screen.getAllByRole('listitem')[2]).toHaveTextContent('0下单');
  rerender(<Timeline items={items} />);
  expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('下单');
  expect(screen.queryByRole('status')).toBeNull();
});
