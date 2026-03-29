import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { VirtualList, virtualRange, type VirtualListHandle } from '../src';

const data = Array.from({ length: 10000 }, (_, i) => i);
const props = {
  data,
  itemKey: (id: number) => id,
  height: 100,
  itemHeight: 20,
  'aria-label': '日志',
  children: (id: number) => <button type="button">行 {id}</button>,
};

it('matches an exhaustive geometric intersection test at boundaries and fractional offsets', () => {
  for (const count of [0, 3, 80])
    for (const y of [-12, 0, 1, 20, 20.75, 77, 10000]) {
      const expected = [];
      const top = Math.max(0, Math.min(count * 20 - 100, y));
      for (let i = 0; i < count; i++)
        if (i * 20 < top + 100 && (i + 1) * 20 > top) expected.push(i);
      const { start, end } = virtualRange(count, 20, 100, y, 0);
      expect(Array.from({ length: end - start }, (_, i) => i + start)).toEqual(expected);
    }
  expect(() => virtualRange(4, 0, 20, 1)).toThrow(RangeError);
  expect(() => virtualRange(4, 20, 20, 1, -1)).toThrow(RangeError);
});

it('preserves focused children during scroll and releases them on blur', () => {
  render(<VirtualList {...props} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(7);
  const button = screen.getByText('行 0');
  act(() => button.focus());
  fireEvent.scroll(screen.getByRole('list'), { target: { scrollTop: 2000 } });
  expect(button).toHaveFocus();
  expect(screen.getAllByRole('listitem')).toHaveLength(10);
  expect(screen.getByText('行 100').parentElement).toHaveAttribute('aria-posinset', '101');
  act(() => button.blur());
  expect(button).not.toBeInTheDocument();
});

it('supports scroll alignment, then clamps scroll position on a shorter data set', () => {
  const ref = createRef<VirtualListHandle>();
  const { rerender } = render(<VirtualList {...props} listRef={ref} />);
  act(() => ref.current!.scrollToIndex(500, 'center'));
  expect(screen.getByRole('list').scrollTop).toBe(9960);
  act(() => ref.current!.scrollToIndex(10500));
  expect(screen.getByText('行 9999')).toBeVisible();
  rerender(<VirtualList {...props} data={data.slice(0, 2)} />);
  expect(screen.getByRole('list').scrollTop).toBe(0);
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
});

it('bounds SSR markup by the viewport and supports rendering all items', () => {
  const html = renderToStaticMarkup(<VirtualList {...props} />);
  expect(html.match(/role="listitem"/g)).toHaveLength(7);
  render(<VirtualList {...props} data={data.slice(0, 15)} virtual={false} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(15);
});
