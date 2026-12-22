import { createRef, StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Masonry, type MasonryRef } from '../src';

const items = [
  { key: 'a', children: <input aria-label="批注" /> },
  { key: 'b', children: <img alt="签收单" /> },
  { key: 'c', children: 'C' },
  { key: 'd', children: 'D' },
] as const;
const cards = () => screen.getAllByRole('listitem');
const positions = () =>
  cards().map((el) => [Number(el.dataset.column), parseFloat(el.style.top)]);

function measurements(width = 600) {
  const sizes = { width, heights: [120, 60, 40, 70] };
  const frames = new Map<number, FrameRequestCallback>();
  let sequence = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(++sequence, callback);
    return sequence;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((handle) => {
    frames.delete(handle);
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => sizes.width);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const index = Array.from(this.parentNode?.children ?? []).indexOf(this);
    return new DOMRect(0, 0, 0, sizes.heights[index] ?? 0);
  });
  const observers = new Set<Observer>();
  class Observer {
    nodes = new Set<Element>();
    constructor(readonly notify: () => void) {
      observers.add(this);
    }
    observe(node: Element) {
      this.nodes.add(node);
    }
    disconnect() {
      observers.delete(this);
    }
  }
  vi.stubGlobal('ResizeObserver', Observer);
  const flush = () =>
    act(() => {
      const jobs = [...frames.values()];
      frames.clear();
      jobs.forEach((callback) => callback(0));
    });
  const notify = () => observers.forEach((observer) => observer.notify());
  return { sizes, frames, observers, flush, notify };
}
afterEach(() => vi.unstubAllGlobals());

test('shortest available column, stable tie, no trailing gutter and no callback churn', () => {
  const { sizes, notify, flush, observers } = measurements();
  const change = vi.fn(),
    ref = createRef<MasonryRef>();
  render(
    <StrictMode>
      <Masonry
        ref={ref}
        items={items}
        columns={2}
        gutter={[12, 10]}
        fresh
        onLayoutChange={change}
      />
    </StrictMode>,
  );
  expect(ref.current?.nativeElement).toBe(screen.getByRole('list'));
  expect(observers.size).toBe(1);
  expect([...observers][0].nodes.size).toBe(5);
  expect(positions()).toEqual([
    [0, 0],
    [1, 0],
    [1, 70],
    [1, 120],
  ]);
  expect(cards()[0].parentElement).toHaveStyle({ height: '190px' });
  expect(change).toHaveBeenCalledTimes(1);
  sizes.heights[1] = 70;
  notify();
  flush();
  expect(positions()[3]).toEqual([0, 130]);
  expect(change).toHaveBeenCalledTimes(2);
  sizes.heights[3] = 80;
  ref.current!.refresh();
  flush();
  expect(cards()[0].parentElement).toHaveStyle({ height: '210px' });
  expect(change).toHaveBeenCalledTimes(2);
});

test('responsive columns, clamped pins, stable source and focus across a resize', () => {
  const { sizes, notify, flush } = measurements();
  const input = [items[0], { ...items[1], column: 4 }, items[2], items[3]];
  render(
    <Masonry
      columns={{ xs: 1, sm: 2, md: 3 }}
      gutter={[{ sm: 10 }, { xs: 8, md: 14 }]}
      items={input}
    />,
  );
  const nodes = cards(),
    field = screen.getByRole('textbox');
  field.focus();
  fireEvent.change(field, { target: { value: '已核对' } });
  expect(positions()[1]).toEqual([1, 0]);
  sizes.width = 780;
  notify();
  flush();
  expect(positions()).toEqual([
    [0, 0],
    [2, 0],
    [1, 0],
    [1, 54],
  ]);
  sizes.width = 310;
  notify();
  flush();
  expect(positions()).toEqual([
    [0, 0],
    [0, 128],
    [0, 196],
    [0, 244],
  ]);
  cards().forEach((el, i) => expect(el).toBe(nodes[i]));
  expect(field).toHaveFocus();
  expect(field).toHaveValue('已核对');
});

test('image load and error share a frame even without fresh, unregister on unmount', () => {
  const { frames, sizes, flush, observers } = measurements();
  const { unmount } = render(<Masonry columns={2} items={items} />);
  const observer = [...observers][0];
  expect(observer.nodes.size).toBe(1);
  const image = screen.getByRole('img');
  sizes.heights[1] = 150;
  fireEvent.load(image);
  fireEvent.error(image);
  expect(frames.size).toBe(1);
  flush();
  expect(positions()).toEqual([
    [0, 0],
    [1, 0],
    [0, 120],
    [1, 150],
  ]);
  fireEvent.load(image);
  unmount();
  expect(frames.size).toBe(0);
  expect(observers.size).toBe(0);
  observer.notify();
  expect(frames.size).toBe(0);
});

test('keyed reorders keep local input data, number 1 differs from string 1, children win', () => {
  measurements();
  const values = [
    { key: 1, data: 'a' },
    { key: '1', data: 'b', children: 'B' },
  ];
  const app = (data: typeof values) => (
    <Masonry
      items={data}
      itemRender={({ data, index }) => <input aria-label={data} data-index={index} />}
    />
  );
  const { rerender } = render(app(values));
  const node = screen.getByRole('textbox');
  fireEvent.change(node, { target: { value: 'memo' } });
  rerender(app([...values].reverse()));
  expect(cards()[0]).toHaveTextContent('B');
  expect(screen.getByRole('textbox')).toBe(node);
  expect(node).toHaveValue('memo');
  expect(node).toHaveAttribute('data-index', '1');
  rerender(app([]));
  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
});

test('a browser without ResizeObserver keeps a readable grid when a child changes size', () => {
  const { sizes, flush } = measurements();
  vi.stubGlobal('ResizeObserver', undefined);
  render(<Masonry items={items} columns={{ xs: 1, sm: 2 }} />);
  const grid = cards()[0].parentElement!;
  expect(grid.style.display).toBe('grid');
  expect(grid.style.gridTemplateColumns).toContain('repeat(2');
  sizes.width = 100;
  fireEvent.resize(window);
  flush();
  expect(grid.style.gridTemplateColumns).toContain('repeat(1');
  expect(cards()[2].style.position).toBe('');
});
