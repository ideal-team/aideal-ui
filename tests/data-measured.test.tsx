import { act, fireEvent, render, screen } from '@testing-library/react';
import { VirtualList, rowOffsets } from '../src';
import { measuredRange } from '../src/data/rowOffsets';

afterEach(() => vi.unstubAllGlobals());

it('uses distinct lower and upper bounds at exact row borders', () => {
  expect(rowOffsets([20, 80, 10])).toEqual([0, 20, 100, 110]);
  expect(measuredRange([0, 20, 100, 110], 80, 20, 0)).toMatchObject({ start: 1, end: 2 });
  expect(measuredRange([0, 20, 100, 110], 80, 20.5, 0)).toMatchObject({ start: 1, end: 3 });
  expect(measuredRange([0], 80, 1, 2)).toMatchObject({ start: 0, end: 0 });
  expect(() => rowOffsets([0])).toThrow(RangeError);
});

it('compensates for growth above the anchor and disconnects stale observers', () => {
  let notify!: (entries: { target: Element; contentRect: { height: number } }[]) => void;
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: typeof notify) {
        notify = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const { unmount } = render(
    <VirtualList
      measure
      data={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]}
      itemKey={(id) => id}
      height={60}
      itemHeight={20}
      aria-label="日志"
    >
      {(id) => <span>事件 {id}</span>}
    </VirtualList>,
  );
  const list = screen.getByRole('list');
  fireEvent.scroll(list, { target: { scrollTop: 45 } });
  const stale = notify;
  const first = screen.getByText('事件 0').parentElement!;
  act(() => notify([{ target: first, contentRect: { height: 60 } }]));
  expect(list.scrollTop).toBe(85);
  expect(screen.getByText('事件 2').parentElement).toHaveStyle({ top: '80px' });
  act(() => stale([{ target: first, contentRect: { height: 100 } }]));
  expect(list.scrollTop).toBe(85);
  unmount();
  expect(disconnect).toHaveBeenCalled();
});
