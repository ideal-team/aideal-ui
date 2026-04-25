import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tabs, Segmented } from '../src/navigation/Tabs';
import { ConfigProvider } from '../src/theme';

const items = [
  { key: 'a', label: '简介', children: <input aria-label="标题" /> },
  { key: 'b', label: '成本', disabled: true, children: '受限' },
  { key: 'c', label: '详情', children: '内容' },
];

it('moves focus without activating until Enter and resets tab stop on exit', async () => {
  const user = userEvent.setup();
  render(<Tabs items={items} />);
  const first = screen.getByRole('tab', { selected: true });
  const panel = screen.getByRole('tabpanel');
  expect(first).toHaveAttribute('aria-controls', panel.id);
  expect(panel).toHaveAttribute('aria-labelledby', first.id);
  await user.tab();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: '详情' })).toHaveFocus();
  expect(first).toHaveAttribute('aria-selected', 'true');
  await user.keyboard('{Enter}{Home}');
  expect(first).toHaveFocus();
  expect(screen.getByRole('tabpanel')).toHaveTextContent('内容');
  await user.tab();
  await user.tab({ shift: true });
  expect(screen.getByRole('tab', { selected: true })).toHaveFocus();
});

it('honors controlled state, RTL arrows and vertical orientation', async () => {
  const user = userEvent.setup(),
    onChange = vi.fn();
  const more = [...items, { key: 'd', label: '其他', children: '其他' }];
  const { rerender } = render(
    <ConfigProvider direction="rtl">
      <Tabs activation="automatic" activeKey="a" items={more} onChange={onChange} />
    </ConfigProvider>,
  );
  await user.tab();
  await user.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('d');
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('简介');
  rerender(<Tabs items={more} activation="automatic" orientation="vertical" />);
  await user.tab();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('详情');
});

it.each([true, false])(
  'controls panel lifetime with destroyOnHidden=%s',
  async (destroyOnHidden) => {
    const user = userEvent.setup();
    render(<Tabs items={items} destroyOnHidden={destroyOnHidden} />);
    await user.type(screen.getByRole('textbox'), '草稿');
    await user.click(screen.getByRole('tab', { name: '详情' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    await user.click(screen.getByRole('tab', { name: '简介' }));
    expect(screen.getByRole('textbox')).toHaveValue(destroyOnHidden ? '' : '草稿');
  },
);

it('renders the first enabled item after removal and no panel if none remain', () => {
  const { rerender } = render(<Tabs items={items} defaultActiveKey="c" />);
  rerender(<Tabs items={items.slice(0, 2)} />);
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('简介');
  rerender(<Tabs items={[items[1]]} />);
  expect(screen.queryByRole('tabpanel')).toBeNull();
});

it('uses radio semantics and submits numeric zero through a native form', async () => {
  const change = vi.fn();
  render(
    <form aria-label="设置">
      <Segmented name="size" legend="行距" options={[0, 1]} onChange={change} />
    </form>,
  );
  expect(screen.getByRole('radio', { name: '0' })).toBeChecked();
  expect(new FormData(screen.getByRole<HTMLFormElement>('form')).get('size')).toBe('0');
  await userEvent.setup().click(screen.getByRole('radio', { name: '1' }));
  expect(change).toHaveBeenCalledExactlyOnceWith(1);
});
