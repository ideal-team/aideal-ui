import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Table } from '../src';

const data = [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }, { id: 'E' }];
const props = {
  columns: [
    {
      key: 'id',
      title: '订单号',
      dataIndex: 'id' as const,
      sorter: (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id),
    },
  ],
  dataSource: data,
  caption: '订单',
  rowKey: 'id' as const,
  pagination: { defaultPageSize: 3 },
};
const box = (name: string) => screen.getByRole('checkbox', { name });

it('only toggles enabled rows on this page, preserving other pages and selection across sort', async () => {
  const user = userEvent.setup(),
    onChange = vi.fn();
  render(
    <Table
      {...props}
      rowSelection={{ onChange, getCheckboxProps: (r) => ({ disabled: r.id === 'B' }) }}
    />,
  );
  await user.click(box('选择 A'));
  expect(box('全选本页')).toBePartiallyChecked();
  expect(box('选择 B')).toBeDisabled();
  await user.click(box('全选本页'));
  expect(box('全选本页')).toBeChecked();
  expect(onChange).toHaveBeenLastCalledWith(['A', 'C'], [data[0], data[2]]);
  await user.click(screen.getByRole('button', { name: '下一页' }));
  await user.click(box('全选本页'));
  expect(onChange).toHaveBeenLastCalledWith(['A', 'C', 'D', 'E'], expect.anything());
  await user.click(box('全选本页'));
  expect(onChange).toHaveBeenLastCalledWith(['A', 'C'], expect.anything());
  await user.click(screen.getByRole('button', { name: '订单号' }));
  await user.click(screen.getByRole('button', { name: '订单号' }));
  expect(box('选择 A')).toBeChecked();
  expect(box('全选本页')).toBeChecked();
});

it('keeps hidden keys without fabricating records, preserves mixed state if owner refuses a change', async () => {
  const user = userEvent.setup(),
    onChange = vi.fn();
  render(<Table {...props} rowSelection={{ onChange, selectedRowKeys: ['missing', 'B'] }} />);
  await user.click(box('全选本页'));
  expect(onChange).toHaveBeenCalledWith(['missing', 'B', 'A', 'C'], data.slice(0, 3));
  expect(box('全选本页')).toBePartiallyChecked();
  expect(box('选择 A')).not.toBeChecked();
});

it('handles disabled pages, loading and no results', () => {
  const { rerender } = render(
    <Table {...props} rowSelection={{ getCheckboxProps: () => ({ disabled: true }) }} />,
  );
  expect(box('全选本页')).toBeDisabled();
  expect(box('全选本页')).not.toBeChecked();
  rerender(<Table {...props} loading rowSelection={{}} />);
  expect(box('选择 A')).toBeDisabled();
  rerender(<Table {...props} dataSource={[]} rowSelection={{}} />);
  expect(screen.getByText('暂无数据')).toHaveAttribute('colspan', '2');
});

it('replaces radio selection rather than merging it', async () => {
  const user = userEvent.setup(),
    onChange = vi.fn();
  render(
    <Table
      {...props}
      rowSelection={{ type: 'radio', defaultSelectedRowKeys: ['D'], onChange }}
    />,
  );
  expect(screen.queryByRole('checkbox')).toBeNull();
  await user.click(screen.getByRole('radio', { name: '选择 C' }));
  expect(onChange).toHaveBeenCalledWith(['C'], [data[2]]);
});
