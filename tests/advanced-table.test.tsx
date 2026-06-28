import { render, screen, fireEvent } from '@testing-library/react';
import { VirtualTable } from '../src';
const data = Array.from({ length: 10000 }, (_, id) => ({
  id,
  name: 'row ' + id,
}));
const columns = [{ key: 'name', title: '名称', dataIndex: 'name' }] as const;
function demo(rows = data) {
  return (
    <VirtualTable
      caption="日志"
      dataSource={rows}
      columns={columns}
      rowKey="id"
      height={100}
      rowHeight={25}
      overscan={1}
    />
  );
}
test('keeps global coordinates over ten thousand records and clamps after a refresh', () => {
  const v = render(demo());
  const table = screen.getByRole('table', { name: '日志' });
  expect(table).toHaveAttribute('aria-rowcount', '10001');
  expect(screen.getAllByRole('row')).toHaveLength(6);
  fireEvent.scroll(table.parentElement!, { target: { scrollTop: 2500 } });
  expect(screen.getByText('row 100').closest('tr')).toHaveAttribute('aria-rowindex', '102');
  expect(screen.queryByText('row 0')).toBeNull();
  expect(screen.getAllByRole('row')).toHaveLength(7);
  v.rerender(demo(data.slice(0, 2)));
  expect(screen.getByText('row 1')).toBeVisible();
  v.rerender(demo([]));
  expect(screen.getByText('暂无数据')).toBeVisible();
});
test('pins the focused row with a second spacer until focus leaves', () => {
  const v = render(
    <VirtualTable
      caption="操作"
      dataSource={data}
      rowKey="id"
      height={60}
      rowHeight={30}
      overscan={0}
      columns={[{ key: 'view', title: '查看', render: (r) => <button>{r.id}</button> }]}
    />,
  );
  const btn = screen.getByRole('button', { name: '0' });
  fireEvent.focus(btn);
  fireEvent.scroll(v.container.firstElementChild!, {
    target: { scrollTop: 900 },
  });
  expect(btn).toBeInTheDocument();
  expect(v.container.querySelector('tr[aria-hidden] td')).toHaveStyle({
    height: '870px',
  });
  fireEvent.blur(btn);
  expect(btn).not.toBeInTheDocument();
});
test('nonvirtual mode renders every row', () => {
  render(
    <VirtualTable
      height={50}
      virtual={false}
      caption="汇总"
      rowKey="id"
      dataSource={data.slice(0, 12)}
      columns={columns}
    />,
  );
  expect(screen.getAllByRole('row')).toHaveLength(13);
});
