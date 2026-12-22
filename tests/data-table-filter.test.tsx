import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { ConfigProvider, Table, type TableColumn, type TableFilterValue } from '../src';

const data = Object.freeze([
  { id: 'A', amount: 50, area: 0, sent: false },
  { id: 'B', amount: 10, area: '0', sent: false },
  { id: 'C', amount: 90, area: 0, sent: true },
  { id: 'D', amount: 5, area: 0, sent: true },
  { id: 'E', amount: 30, area: '0', sent: true },
  { id: 'F', amount: 60, area: 2, sent: false },
]);
type Order = (typeof data)[number];
const id: TableColumn<Order> = { key: 'id', title: '订单号', dataIndex: 'id' };
const area: TableColumn<Order> = {
  key: 'area',
  title: '站点',
  dataIndex: 'area',
  filters: [
    { value: 0, text: '东站' },
    { value: '0', text: '西站' },
    { value: 2, text: '南站', disabled: true },
  ],
  onFilter: (value, row) => row.area === value,
};
const status: TableColumn<Order> = {
  key: 'sent',
  title: '发货',
  dataIndex: 'sent',
  filterMultiple: false,
  filters: [
    { value: false, text: '待发货' },
    { value: true, text: '已发货' },
  ],
  onFilter: (value, row) => row.sent === value,
};
const amount: TableColumn<Order> = {
  key: 'amount',
  title: '金额',
  dataIndex: 'amount',
  sorter: (a, b) => a.amount - b.amount,
};
const props = {
  columns: [id, area, status, amount],
  dataSource: data,
  rowKey: 'id' as const,
  caption: '订单',
};
const ids = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);
const button = (name: string) => screen.getByRole('button', { name });
const checkbox = (name: string) => screen.getByRole('checkbox', { name });

test('intersects columns, unions choices, preserves typed zero and false, and clears one column', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(<Table {...props} onFilterChange={change} />);
  await user.click(button('筛选 站点'));
  expect(checkbox('南站')).toBeDisabled();
  await user.click(checkbox('东站'));
  expect(ids()).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
  await user.click(checkbox('西站'));
  await user.click(button('确定'));
  expect(ids()).toEqual(['A', 'B', 'C', 'D', 'E']);
  expect(change).toHaveBeenLastCalledWith({ area: [0, '0'], sent: null }, 'area');
  await user.click(button('筛选 发货'));
  await user.click(screen.getByRole('radio', { name: '待发货' }));
  await user.click(button('确定'));
  expect(change).toHaveBeenLastCalledWith({ area: [0, '0'], sent: [false] }, 'sent');
  expect(ids()).toEqual(['A', 'B']);
  await user.click(button('筛选 站点'));
  await user.click(button('清除'));
  expect(change).toHaveBeenLastCalledWith({ area: null, sent: [false] }, 'area');
  expect(ids()).toEqual(['A', 'B', 'F']);
});

test('filters before comparing records and paginating, resets the accepted local page, and handles empty results', async () => {
  const user = userEvent.setup();
  const compare = vi.fn((a: Order, b: Order) => a.amount - b.amount);
  const columns = [
    id,
    { ...area, defaultFilteredValue: Object.freeze([0]) },
    status,
    { ...amount, sorter: compare },
  ];
  render(
    <Table
      {...props}
      columns={columns}
      defaultSort={{ columnKey: 'amount', order: 'ascend' }}
      pagination={{ defaultPageSize: 2, showTotal: (n) => '共 ' + n + ' 笔' }}
    />,
  );
  expect(ids()).toEqual(['D', 'A']);
  expect(screen.getByText('共 3 笔')).toBeInTheDocument();
  expect(compare.mock.calls.flat().every((row) => row.area === 0)).toBe(true);
  await user.click(button('下一页'));
  expect(ids()).toEqual(['C']);
  await user.click(button('筛选 站点'));
  await user.click(button('清除'));
  expect(ids()).toEqual(['D', 'B']);
  expect(screen.getByText('共 6 笔')).toBeInTheDocument();
  expect(data.map((row) => row.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
});

test('the keyboard can cancel or confirm drafts; outer form stays isolated', async () => {
  const user = userEvent.setup(),
    change = vi.fn(),
    submit = vi.fn();
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Table {...props} onFilterChange={change} />
    </form>,
  );
  const trigger = button('筛选 站点');
  trigger.focus();
  await user.keyboard('{Enter}');
  expect(checkbox('东站')).toHaveFocus();
  await user.keyboard(' {Escape}');
  expect(change).not.toHaveBeenCalled();
  expect(trigger).toHaveFocus();
  await user.keyboard(' ');
  expect(checkbox('东站')).not.toBeChecked();
  await user.keyboard(' {Enter}');
  expect(ids()).toEqual(['A', 'C', 'D']);
  expect(trigger).toHaveFocus();
  await user.click(button('筛选 发货'));
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('radio', { name: '已发货' })).toBeChecked();
  expect([...new FormData(screen.getByRole('table').closest('form')!).entries()]).toEqual([]);
  await user.keyboard('{Enter}');
  expect(ids()).toEqual(['C', 'D']);
  expect(submit).not.toHaveBeenCalled();
});

test('controlled null overrides defaults; ignored proposals leave page two intact', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  const app = (filteredValue: readonly TableFilterValue[] | null) => (
    <Table
      {...props}
      columns={[id, { ...area, filteredValue, defaultFilteredValue: [0] }]}
      onFilterChange={change}
      pagination={{ defaultCurrent: 2, defaultPageSize: 2 }}
    />
  );
  const { rerender } = render(app(null));
  expect(ids()).toEqual(['C', 'D']);
  await user.click(button('筛选 站点'));
  await user.click(checkbox('西站'));
  await user.click(button('确定'));
  expect(change).toHaveBeenCalledExactlyOnceWith({ area: ['0'] }, 'area');
  expect(ids()).toEqual(['C', 'D']);
  rerender(app(Object.freeze(['0'])));
  expect(ids()).toEqual(['B', 'E']);
  rerender(app([99]));
  expect(screen.getByText('暂无数据')).toBeInTheDocument();
  rerender(app(null));
  expect(ids()).toEqual(['A', 'B']);
});

test('the header only selects eligible matching rows and keeps keys hidden by filters', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <Table
      {...props}
      rowSelection={{ onChange: change, getCheckboxProps: (r) => ({ disabled: r.id === 'C' }) }}
      pagination={{ defaultPageSize: 2 }}
    />,
  );
  await user.click(checkbox('选择 B'));
  await user.click(button('筛选 站点'));
  await user.click(checkbox('东站'));
  await user.click(button('确定'));
  expect(checkbox('选择 C')).toBeDisabled();
  await user.click(checkbox('全选本页'));
  expect(change).toHaveBeenLastCalledWith(['B', 'A'], [data[0]]);
  await user.click(button('筛选 站点'));
  await user.click(button('清除'));
  expect(checkbox('选择 B')).toBeChecked();
  expect(checkbox('选择 A')).toBeChecked();
});

test('remote mode preserves supplied rows, loading wipes drafts, and callbacks cannot mutate state', async () => {
  const user = userEvent.setup();
  const columns = [id, { ...area, onFilter: undefined }];
  const app = (loading: boolean) => (
    <ConfigProvider locale="en-US">
      <Table
        {...props}
        columns={columns}
        loading={loading}
        onFilterChange={(next) => next.area?.push('0')}
      />
    </ConfigProvider>
  );
  const { rerender } = render(app(false));
  await user.click(button('Filter 站点'));
  await user.click(checkbox('东站'));
  rerender(app(true));
  expect(button('Filter 站点')).toBeDisabled();
  rerender(app(false));
  expect(screen.queryByRole('group')).not.toBeInTheDocument();
  await user.click(button('Filter 站点'));
  expect(checkbox('东站')).not.toBeChecked();
  await user.click(checkbox('东站'));
  await user.click(button('Apply'));
  expect(ids()).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
  await user.click(button('Filter 站点'));
  expect(checkbox('西站')).not.toBeChecked();
});

test('invalid keys are checked before filtering and duplicate option values fail in SSR', () => {
  const columns = [id, { ...area, filteredValue: [0] }];
  expect(() =>
    renderToStaticMarkup(
      <Table {...props} columns={columns} dataSource={[data[0], { ...data[1], id: 'A' }]} />,
    ),
  ).toThrow(/Duplicate row key/);
  expect(() =>
    renderToStaticMarkup(
      <Table
        {...props}
        columns={[
          {
            ...area,
            filters: [
              { text: '甲', value: 0 },
              { text: '乙', value: 0 },
            ],
          },
        ]}
      />,
    ),
  ).toThrow(/Duplicate Table filter/);
});

test('filter proposals follow stable column keys independently of controlled page and option order', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  const other = { ...area, key: '__proto__' };
  const { rerender } = render(
    <Table
      {...props}
      columns={[id, other]}
      pagination={{ current: 2, pageSize: 2 }}
      onFilterChange={change}
    />,
  );
  await user.click(button('筛选 站点'));
  await user.click(checkbox('东站'));
  await user.click(button('确定'));
  expect(ids()).toEqual(['D']);
  const filters = change.mock.calls[0][0];
  expect(Object.prototype.hasOwnProperty.call(filters, '__proto__')).toBe(true);
  expect(filters['__proto__']).toEqual([0]);
  rerender(
    <Table
      {...props}
      columns={[id, { ...other, filters: [...area.filters!].reverse() }]}
      pagination={{ current: 2, pageSize: 2 }}
    />,
  );
  expect(ids()).toEqual(['D']);
  await user.click(button('筛选 站点'));
  expect(checkbox('东站')).toBeChecked();
  await user.click(checkbox('西站'));
  await user.click(screen.getByRole('cell', { name: 'D' }));
  expect(ids()).toEqual(['D']);
});
