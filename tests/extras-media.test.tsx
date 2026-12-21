import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Image, Carousel, type CarouselRef } from '../src';
import { createRef } from 'react';
it('tries one fallback, drops srcSet and can retry a replacement image', () => {
  const v = render(<Image src="a.jpg" srcSet="a2.jpg 2x" fallback="b.jpg" alt="包裹" />);
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByRole('img')).toHaveAttribute('src', 'b.jpg');
  expect(screen.getByRole('img')).not.toHaveAttribute('srcset');
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByRole('img')).toHaveTextContent('包裹');
  v.rerender(<Image src="new.jpg" alt="包裹" preview />);
  expect(screen.getByRole('button', { name: '预览 包裹' })).toBeEnabled();
});
it('cycles through slides and keeps hidden actions out of the accessibility tree', async () => {
  const ref = createRef<CarouselRef>(),
    u = userEvent.setup();
  render(
    <Carousel label="凭证" ref={ref}>
      <button>一</button>
      <button>二</button>
    </Carousel>,
  );
  expect(screen.queryByRole('button', { name: '二' })).toBeNull();
  await u.click(screen.getByText('上一张'));
  expect(screen.getByRole('button', { name: '二' })).toBeVisible();
  act(() => ref.current?.next());
  expect(screen.getByRole('button', { name: '一' })).toBeVisible();
});
it('stops on focus and clears timers when removed', () => {
  vi.useFakeTimers();
  try {
    const v = render(
      <Carousel label="凭证" autoplay autoplaySpeed={2000}>
        <div>A</div>
        <div>B</div>
      </Carousel>,
    );
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText('B')).toBeVisible();
    fireEvent.focus(screen.getByText('下一张'));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText('B')).toBeVisible();
    fireEvent.click(screen.getByText('播放'));
    v.unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
