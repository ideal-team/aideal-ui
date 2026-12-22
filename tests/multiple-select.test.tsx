import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ConfigProvider,
  Form,
  Select,
  TreeSelect,
  VirtualTree,
  createFormStore,
  type TreeKey,
} from '../src';

const options = [
  { value: 0, label: '东站' },
  { value: 'fixed', label: '停用站', disabled: true },
  { value: '0', label: '西站' },
  { value: 'bus', label: '汽车站' },
] as const;
const tree = [
  {
    key: 'north',
    title: '北区',
    children: [
      { key: 0, title: '东站' },
      { key: '0', title: '西站' },
    ],
  },
  { key: 'south', title: '南区', disabled: true, children: [{ key: 'fixed', title: '东站' }] },
];
const button = (name: string) => screen.getByRole('button', { name });

test('the ordered set of typed keys survives filtering, toggling and Escape', async () => {
  const user = userEvent.setup(),
    onChange = vi.fn();
  const submit = vi.fn((e) => e.preventDefault());
  render(
    <form onSubmit={submit}>
      <Select aria-label="站点" mode="multiple" options={options} onChange={onChange} />
    </form>,
  );
  await user.tab();
  await user.keyboard('{ArrowDown}');
  const input = screen.getByRole('combobox');
  expect(input).toHaveFocus();
  expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  await user.keyboard('东{ArrowDown}{Enter}');
  expect(input).toHaveValue('');
  expect(input).toHaveFocus();
  expect(screen.getByRole('option', { name: '东站', selected: true })).toBeVisible();
  await user.keyboard('{ArrowDown}{Enter}');
  expect(onChange.mock.calls).toEqual([[[0]], [[0, '0']]]);
  expect(screen.getByRole('status')).toHaveTextContent('已选 2 项');
  await user.click(screen.getByRole('option', { name: '停用站' }));
  await user.click(screen.getByRole('option', { name: '东站' }));
  expect(onChange).toHaveBeenCalledTimes(3);
  expect(onChange).toHaveBeenLastCalledWith(['0']);
  await user.keyboard('{Escape}');
  expect(button('站点')).toHaveFocus();
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(submit).not.toHaveBeenCalled();
});

test('removal, Backspace and clear preserve disabled, unique, immutable defaults', async () => {
  const user = userEvent.setup(),
    change = vi.fn(),
    clear = vi.fn();
  const baseline = Object.freeze([0, 0, 'fixed', '0']);
  render(
    <form aria-label="订单">
      <Select
        options={options}
        name="store"
        aria-label="站点"
        mode="multiple"
        allowClear
        defaultValue={baseline}
        onChange={change}
        onClear={clear}
      />
      <button type="reset">重置</button>
    </form>,
  );
  const fields = () => new FormData(screen.getByRole('form') as HTMLFormElement).getAll('store');
  expect(fields()).toEqual(['0', 'fixed', '0']);
  expect(screen.queryByLabelText('移除 停用站')).toBeNull();
  await user.click(button('移除 东站'));
  expect(button('站点')).toHaveFocus();
  expect(change).toHaveBeenLastCalledWith(['fixed', '0']);
  await user.click(button('站点'));
  const input = screen.getByRole('combobox');
  await user.keyboard('西{Backspace}');
  fireEvent.keyDown(input, { key: 'Backspace', isComposing: true });
  fireEvent.keyDown(input, { key: 'Backspace', repeat: true });
  expect(change).toHaveBeenCalledTimes(1);
  await user.keyboard('{Backspace}');
  expect(change).toHaveBeenLastCalledWith(['fixed']);
  expect(screen.queryByLabelText('清除')).toBeNull();
  await user.click(button('重置'));
  expect(fields()).toEqual(['0', 'fixed', '0']);
  expect(change).toHaveBeenCalledTimes(2);
  await user.click(button('清除'));
  expect(clear).toHaveBeenCalledOnce();
  expect(fields()).toEqual(['fixed']);
  expect(baseline).toEqual([0, 0, 'fixed', '0']);
});

test('controlled refusal changes neither tags nor form data, even for temporarily missing options', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  const view = (disabled: boolean) => (
    <>
      <form id="order" aria-label="订单" />
      <ConfigProvider disabled={disabled}>
        <Select
          mode="multiple"
          name="stores"
          form="order"
          aria-label="站点"
          options={options}
          value={['external', 0]}
          onChange={change}
          allowClear
        />
      </ConfigProvider>
    </>
  );
  const page = render(view(false));
  const fields = () => new FormData(screen.getByRole('form') as HTMLFormElement).getAll('stores');
  await user.click(button('移除 external'));
  await user.click(button('清除'));
  await user.click(button('站点'));
  await user.click(screen.getByRole('option', { name: '西站' }));
  expect(change.mock.calls).toEqual([[[0]], [[]], [['external', 0, '0']]]);
  expect(fields()).toEqual(['external', '0']);
  page.rerender(view(true));
  expect(fields()).toEqual([]);
  expect(button('站点')).toBeDisabled();
  expect(button('移除 东站')).toBeDisabled();
  page.rerender(view(false));
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(fields()).toEqual(['external', '0']);
});

test('non-search listbox uses Home, End and Space, clear remains a keyboard button', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <Select
      mode="multiple"
      aria-label="站点"
      showSearch={false}
      allowClear
      options={options}
      onChange={change}
    />,
  );
  await user.click(button('站点'));
  expect(screen.getByRole('listbox')).toHaveFocus();
  await user.keyboard('{End} {Home} ');
  expect(change).toHaveBeenLastCalledWith(['bus', 0]);
  await user.tab({ shift: true });
  expect(button('移除 东站')).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(change).toHaveBeenLastCalledWith(['bus']);
  await user.tab();
  expect(button('清除')).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(change).toHaveBeenLastCalledWith([]);
  expect(button('站点')).toHaveFocus();
});

test('TreeSelect exposes all selected nodes, no parent cascade, and respects disabled ancestors', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <TreeSelect multiple aria-label="配送" treeData={tree} defaultExpandAll onChange={change} />,
  );
  await user.click(button('配送'));
  const input = screen.getByRole('searchbox');
  expect(input).toHaveFocus();
  expect(screen.getByRole('tree')).toHaveAttribute('aria-multiselectable', 'true');
  await user.keyboard('{ArrowDown}{ArrowDown} {ArrowDown}{Enter}');
  expect(change.mock.calls).toEqual([[[0]], [[0, '0']]]);
  expect(screen.getAllByRole('treeitem', { selected: true })).toHaveLength(2);
  expect(screen.getByRole('treeitem', { name: '北区' })).toHaveAttribute(
    'aria-selected',
    'false',
  );
  await user.click(input);
  await user.keyboard('东站');
  const off = screen.getByRole('option', { name: '南区 / 东站' });
  expect(off).toHaveAttribute('aria-disabled', 'true');
  await user.click(off);
  expect(change).toHaveBeenCalledTimes(2);
  await user.click(screen.getByRole('option', { name: '北区 / 东站', selected: true }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByRole('treeitem', { name: '西站', selected: true })).toBeVisible();
  await user.click(button('移除 北区 / 西站'));
  expect(change).toHaveBeenLastCalledWith([]);
});

test('typed Form fields submit and reset controlled TreeSelect arrays', async () => {
  const user = userEvent.setup(),
    save = vi.fn();
  const form = createFormStore<{ stores: TreeKey[] }>({ stores: [0] });
  render(
    <Form form={form} onFinish={save}>
      <Form.Item label="自提" hint="请核对" form={form} name="stores">
        {({ value, setValue, control }) => (
          <TreeSelect
            {...control}
            multiple
            aria-label="自提"
            value={value}
            onChange={setValue}
            treeData={tree}
          />
        )}
      </Form.Item>
      <button type="submit">保存</button>
      <button type="reset">重置</button>
    </Form>,
  );
  expect(button('自提')).toHaveAccessibleDescription('请核对 已选 1 项');
  await user.click(screen.getByText('自提'));
  await user.keyboard('{Enter}');
  expect(save).not.toHaveBeenCalled();
  await user.keyboard('西站{ArrowDown}{Enter}{Escape}');
  await user.click(button('保存'));
  expect(save).toHaveBeenCalledExactlyOnceWith({ stores: [0, '0'] });
  await user.click(button('重置'));
  expect(form.getFieldValue('stores')).toEqual([0]);
  expect(screen.getByRole('status')).toHaveTextContent('已选 1 项');
});

test('VirtualTree toggles a second independent key even outside Picker', async () => {
  const user = userEvent.setup(),
    select = vi.fn();
  render(
    <VirtualTree
      multiple
      treeData={tree}
      height={120}
      aria-label="区域"
      onSelect={select}
      defaultExpandAll
      defaultSelectedKeys={[0]}
    />,
  );
  await user.tab();
  await user.keyboard('{ArrowDown} {ArrowUp} ');
  expect(select.mock.calls.map((c) => c[0])).toEqual([[0, '0'], ['0']]);
  expect(screen.getAllByRole('treeitem', { selected: true })).toHaveLength(1);
});

test('single selection still uses a scalar or null, and submitting zero is opt-in', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <form aria-label="订单">
      <Select
        name="store"
        aria-label="站点"
        options={options}
        defaultValue={0}
        onChange={change}
        allowClear
      />
    </form>,
  );
  const fields = () => new FormData(screen.getByRole('form') as HTMLFormElement).getAll('store');
  expect(fields()).toEqual(['0']);
  await user.click(button('站点 · 东站'));
  await user.click(screen.getByRole('option', { name: '东站' }));
  expect(change).not.toHaveBeenCalled();
  await user.click(button('清除'));
  expect(change).toHaveBeenCalledExactlyOnceWith(null);
  expect(fields()).toEqual([]);
  await user.click(button('站点'));
  await user.keyboard('{ArrowDown}{Enter}');
  expect(change).toHaveBeenLastCalledWith(0);
});
