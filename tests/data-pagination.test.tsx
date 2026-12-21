import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination, pageRange } from '../src';

it('clamps the visible page and supplies an exclusive slice end, including empty data', () => {
  expect(pageRange(0, 8, 10)).toEqual({ pages: 1, page: 1, start: 0, end: 0 });
  expect(pageRange(31, 11, 10)).toEqual({ pages: 4, page: 4, start: 30, end: 31 });
  for (const invalid of [0, NaN, Infinity, -2, 2.5]) {
    expect(() => pageRange(100, 1, invalid)).toThrow(RangeError);
  }
  expect(() => pageRange(-1, 1, 10)).toThrow(RangeError);
});

it('never renders a number of buttons proportional to the result count', async () => {
  const user = userEvent.setup();
  render(<Pagination total={1e9} defaultCurrent={400} />);
  expect(screen.getAllByRole('button')).toHaveLength(11);
  await user.click(screen.getByRole('button', { name: '跳到第 405 页' }));
  expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('405');
});

it('keeps controlled state with its owner and reports a single clamped pair on resize', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn(),
    onShowSizeChange = vi.fn();
  const { rerender } = render(
    <Pagination
      current={8}
      total={80}
      pageSize={10}
      onChange={onChange}
      onShowSizeChange={onShowSizeChange}
    />,
  );
  await user.selectOptions(screen.getByRole('combobox'), '50');
  expect(onShowSizeChange).toHaveBeenCalledWith(8, 50);
  expect(onChange).toHaveBeenCalledWith(2, 50);
  expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('8');
  rerender(
    <Pagination
      current={8}
      total={0}
      onChange={onChange}
      showTotal={(_, range) => range.join('-')}
    />,
  );
  expect(screen.getByText('0-0')).toBeVisible();
  expect(screen.getByRole('button', { current: 'page' })).toBeDisabled();
  expect(onChange).toHaveBeenCalledTimes(1);
});

it('supports Enter without submitting a surrounding form and respects disabled', async () => {
  const user = userEvent.setup();
  const submit = vi.fn((e) => e.preventDefault());
  const { rerender } = render(
    <form onSubmit={submit}>
      <Pagination total={60} showQuickJumper />
    </form>,
  );
  await user.type(screen.getByRole('textbox'), '3{Enter}');
  await user.click(screen.getByRole('button', { name: '下一页' }));
  expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('4');
  expect(submit).not.toHaveBeenCalled();
  rerender(<Pagination total={60} disabled showQuickJumper />);
  for (const el of screen.getAllByRole('button')) expect(el).toBeDisabled();
  expect(screen.getByRole('textbox')).toBeDisabled();
  rerender(<Pagination total={1} hideOnSinglePage />);
  expect(screen.queryByRole('navigation')).toBeNull();
});

import { ConfigProvider } from '../src';

it('respects nested locale and explicit disabled overrides', () => {
  render(
    <ConfigProvider locale="en-US" disabled>
      <Pagination total={60} />
      <Pagination total={60} disabled={false} locale={{ next: 'More' }} />
    </ConfigProvider>,
  );
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'More' })).toBeEnabled();
});
