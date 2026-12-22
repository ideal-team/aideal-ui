import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render, screen, within, act } from '@testing-library/react';
import { Listy, type ListyRef } from '../src';

const rows = Array.from({ length: 10000 }, (_, n) => ({
  id: n,
  title: '票据 ' + n,
  city: n < 5000 ? '广州' : '东莞',
}));
const base = {
  items: rows,
  rowKey: 'id' as const,
  itemRender: (row: (typeof rows)[number]) => <button>{row.title}</button>,
  'aria-label': '票据列表',
};
const group = {
  key: (r: (typeof rows)[number]) => r.city,
  title: (city: string, items: readonly unknown[]) => city + ' ' + items.length,
};
it('renders a grouped SSR list in first-seen order and retains original item indexes', () => {
  const html = renderToStaticMarkup(
    <Listy
      {...base}
      items={[rows[1], rows[6000], rows[3]]}
      group={group}
      itemRender={(r, i) => r.title + ':' + i}
    />,
  );
  expect(html).toContain('广州 2');
  expect(html.indexOf('票据 3:2')).toBeLessThan(html.indexOf('东莞 1'));
  expect(html).toContain('票据 6000:1');
});
it('keeps numeric keys distinct from string keys and rejects duplicates', () => {
  const itemRender = (n: string | number) => n;
  expect(
    renderToStaticMarkup(<Listy items={[0, '0']} rowKey={(n) => n} itemRender={itemRender} />),
  ).toContain('listitem');
  expect(() =>
    renderToStaticMarkup(<Listy items={[0, 0]} rowKey={(n) => n} itemRender={itemRender} />),
  ).toThrow(/Duplicate/);
  expect(() => renderToStaticMarkup(<Listy {...base} height={0} />)).toThrow(RangeError);
});
it('uses a bounded DOM and supports key, group, pixel and automatic alignment', () => {
  const ref = createRef<ListyRef>();
  const scroll = vi.fn();
  render(
    <Listy
      {...base}
      group={group}
      height={144}
      scrollWidth={900}
      virtual
      ref={ref}
      onScroll={scroll}
    />,
  );
  const list = screen.getByRole('list', { name: '票据列表' });
  expect(within(list).getAllByRole('listitem').length).toBeLessThan(12);
  expect(list.firstElementChild).toHaveStyle({ minWidth: '900px' });
  act(() => ref.current!.scrollTo({ groupKey: '东莞' }));
  expect(list.scrollTop).toBe(5001 * 48);
  expect(screen.getByText('东莞 5000')).toBeVisible();
  act(() => ref.current!.scrollTo({ key: 5000, align: 'auto' }));
  expect(list.scrollTop).toBe(5001 * 48);
  act(() => ref.current!.scrollTo({ index: 10, align: 'bottom', offset: 3 }));
  expect(list.scrollTop).toBe(12 * 48 - 144 + 3);
  act(() => ref.current!.scrollTo({ top: 99, left: 12 }));
  expect(list.scrollLeft).toBe(12);
  fireEvent.scroll(list);
  expect(scroll).toHaveBeenCalled();
  act(() => ref.current!.scrollTo({ key: 'missing' }));
  expect(list.scrollTop).toBe(99);
  act(() => ref.current!.scrollTo());
  expect(list.scrollTop).toBe(0);
  act(() => ref.current!.focus());
  expect(list).toHaveFocus();
});
it('pins a single active header, switches groups and tolerates shrinking data', () => {
  const ref = createRef<ListyRef>();
  const view = (items: typeof rows) => (
    <Listy {...base} items={items} group={group} height={144} virtual sticky ref={ref} />
  );
  const ui = render(view(rows));
  act(() => ref.current!.scrollTo(4000));
  expect(screen.getByText('广州 5000').parentElement).toHaveStyle({ top: '4000px' });
  act(() => ref.current!.scrollTo({ key: 9000 }));
  expect(screen.queryByText('广州 5000')).toBeNull();
  expect(screen.getByText('东莞 5000')).toBeInTheDocument();
  expect(screen.getByText('票据 9000')).toBeInTheDocument();
  ui.rerender(view([]));
  expect(screen.getByRole('list').scrollTop).toBe(0);
  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
});
it('falls back to unrestricted normal flow without a height and exposes scrolling on the ref', () => {
  const ref = createRef<ListyRef>();
  render(<Listy {...base} items={rows.slice(0, 12)} virtual ref={ref} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(12);
  act(() => ref.current!.scrollTo(18));
  expect(screen.getByRole('list').scrollTop).toBe(18);
});
