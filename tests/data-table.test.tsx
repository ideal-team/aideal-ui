import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table, type TableColumn } from '../src';

const data = Object.freeze([
  { id: 'A', amount: 50 },
  { id: 'B', amount: 10 },
  { id: 'C', amount: 90 },
  { id: 'D', amount: 10 },
]);
const columns: TableColumn<(typeof data)[number]>[] = [
  { key: 'id', title: '编号', dataIndex: 'id' },
  {
    key: 'amount',
    title: '金额',
    render: (r) => r.amount + ' 元',
    sorter: (a, b) => a.amount - b.amount,
  },
];
const props = { columns, rowKey: 'id' as const, dataSource: data, caption: '订单' };
const ids = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

it('sorts across pages, preserves ties, and restores original order', async () => {
  const user = userEvent.setup();
  render(<Table {...props} pagination={{ defaultPageSize: 2 }} />);
  const sort = screen.getByRole('button', { name: '金额' });
  expect(ids()).toEqual(['A', 'B']);
  await user.click(sort);
  expect(ids()).toEqual(['B', 'D']);
  expect(sort.closest('th')).toHaveAttribute('aria-sort', 'ascending');
  await user.keyboard(' ');
  expect(ids()).toEqual(['C', 'A']);
  expect(sort.closest('th')).toHaveAttribute('aria-sort', 'descending');
  await user.click(screen.getByRole('button', { name: '下一页' }));
  expect(ids()).toEqual(['B', 'D']);
  await user.click(sort);
  expect(ids()).toEqual(['C', 'D']);
  expect(sort.closest('th')).not.toHaveAttribute('aria-sort');
  expect(data.map((row) => row.id)).toEqual(['A', 'B', 'C', 'D']);
});

it('distinguishes a controlled null from an omitted sort, supports remote ordering', async () => {
  const user = userEvent.setup(),
    onSortChange = vi.fn();
  const { rerender } = render(<Table {...props} sort={null} onSortChange={onSortChange} />);
  await user.click(screen.getByRole('button', { name: '金额' }));
  expect(onSortChange).toHaveBeenCalledWith({ columnKey: 'amount', order: 'ascend' });
  expect(ids()).toEqual(['A', 'B', 'C', 'D']);
  rerender(
    <Table
      {...props}
      columns={[columns[0], { ...columns[1], sorter: true }]}
      sort={{ columnKey: 'amount', order: 'ascend' }}
    />,
  );
  expect(ids()).toEqual(['A', 'B', 'C', 'D']);
  expect(screen.getByRole('columnheader', { name: '金额' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});

it('clamps the local page on deletion, distinguishes loading from empty', () => {
  const pager = { current: 2, pageSize: 3 };
  const { rerender } = render(<Table {...props} pagination={pager} />);
  expect(ids()).toEqual(['D']);
  rerender(<Table {...props} dataSource={data.slice(0, 3)} pagination={pager} />);
  expect(ids()).toEqual(['A', 'B', 'C']);
  expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('1');
  rerender(<Table {...props} dataSource={[]} loading />);
  expect(screen.getByRole('table', { name: '订单' })).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText('暂无数据')).toBeNull();
  rerender(<Table {...props} dataSource={[]} />);
  expect(screen.getByText('暂无数据')).toHaveAttribute('colspan', '2');
});

it('rejects ambiguous identities during server rendering', () => {
  expect(() => renderToStaticMarkup(<Table {...props} rowKey={() => 1} />)).toThrow(
    'Duplicate row key',
  );
  expect(() =>
    renderToStaticMarkup(<Table {...props} columns={[columns[0], columns[0]]} />),
  ).toThrow('unique column keys');
});
