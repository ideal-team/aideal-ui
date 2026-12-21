import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AutoComplete, ConfigProvider, Select, TreeSelect } from '../src';

test.each(['Select', 'TreeSelect'])(
  '%s ends the search when disabled without losing the choice',
  async (kind) => {
    const user = userEvent.setup();
    const change = vi.fn();
    const tree = kind === 'TreeSelect';
    const shared = { 'aria-label': '门店', showSearch: true, defaultValue: 0, onChange: change };
    const view = (locked: boolean) => (
      <ConfigProvider disabled={tree && locked}>
        {tree ? (
          <TreeSelect
            {...shared}
            treeData={[
              { key: 0, title: '东站' },
              { key: 1, title: '西站' },
            ]}
          />
        ) : (
          <Select
            {...shared}
            disabled={locked}
            options={[
              { value: 0, label: '东站' },
              { value: 1, label: '西站' },
            ]}
          />
        )}
        <button>返回订单</button>
      </ConfigProvider>
    );
    const page = render(view(false));
    const trigger = screen.getByRole('button', { name: '门店 · 东站' });
    await user.click(trigger);
    await user.keyboard('西{ArrowDown}');
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-activedescendant');
    page.rerender(view(true));
    expect(trigger).toBeDisabled();
    expect(screen.queryByRole('listbox')).toBeNull();
    const other = screen.getByText('返回订单');
    await user.click(other);
    page.rerender(view(false));
    expect(other).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('东站');
    await user.click(trigger);
    const input = screen.getByLabelText('搜索门店');
    expect(input).toHaveValue('');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(screen.getByRole(tree ? 'tree' : 'listbox')).toBeInTheDocument();
    expect(change).not.toHaveBeenCalled();
  },
);

test('a final input after compositionend updates the controlled value but searches once', () => {
  const search = vi.fn();
  function Controlled() {
    const [text, write] = useState('');
    return (
      <>
        <AutoComplete options={[]} value={text} onChange={write} onSearch={search} />
        <output>{text}</output>
      </>
    );
  }
  render(<Controlled />);
  const input = screen.getByRole('combobox');
  fireEvent.compositionStart(input);
  fireEvent.input(input, { target: { value: 'z' } });
  expect(screen.getByRole('status')).toHaveTextContent('z');
  expect(search).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input, { target: { value: '张' } });
  fireEvent.input(input, { target: { value: '张' } });
  expect(screen.getByRole('status')).toHaveTextContent('张');
  expect(search).toHaveBeenCalledExactlyOnceWith('张');
  fireEvent.input(input, { target: { value: '张三' } });
  fireEvent.input(input, { target: { value: '张' } });
  expect(search.mock.calls).toEqual([['张'], ['张三'], ['张']]);
});

test('a different trailing input is a new search, and a later composition may repeat the term', () => {
  const search = vi.fn();
  render(<AutoComplete options={[]} onSearch={search} />);
  const input = screen.getByRole('combobox');
  fireEvent.compositionStart(input);
  fireEvent.compositionEnd(input, { target: { value: '张' } });
  fireEvent.input(input, { target: { value: '张三' } });
  fireEvent.compositionStart(input);
  fireEvent.input(input, { target: { value: '张' } });
  fireEvent.compositionEnd(input);
  expect(search.mock.calls).toEqual([['张'], ['张三'], ['张']]);
});

test('a controlled parent can reject text and search it again in a later task', () => {
  vi.useFakeTimers();
  try {
    const search = vi.fn();
    render(<AutoComplete options={[]} value="" onSearch={search} />);
    const input = screen.getByRole('combobox');
    fireEvent.compositionStart(input);
    fireEvent.compositionEnd(input, { target: { value: '张' } });
    vi.runOnlyPendingTimers();
    fireEvent.input(input, { target: { value: '张' } });
    expect(search.mock.calls).toEqual([['张'], ['张']]);
  } finally {
    vi.useRealTimers();
  }
});

test.each(['disabled', 'readOnly'])('AutoComplete discards the highlight on %s', (flag) => {
  const view = (locked: boolean) => (
    <AutoComplete {...{ [flag]: locked }} options={[{ value: '东站' }]} />
  );
  const page = render(view(false));
  const input = screen.getByRole('combobox');
  fireEvent.input(input, { target: { value: '东' } });
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(input).toHaveAttribute('aria-activedescendant');
  page.rerender(view(true));
  page.rerender(view(false));
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(input).not.toHaveAttribute('aria-activedescendant');
  expect(input).toHaveValue('东');
});
