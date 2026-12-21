import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Empty, Skeleton, ConfigProvider } from '../src';
it('does not mount empty actions while waiting', async () => {
  const u = userEvent.setup(),
    reset = vi.fn();
  function View({ busy }: { busy: boolean }) {
    return (
      <Skeleton loading={busy}>
        <Empty description="没有匹配项">
          <button onClick={reset}>清除筛选</button>
        </Empty>
      </Skeleton>
    );
  }
  const v = render(<View busy />);
  expect(screen.getByRole('status')).toHaveTextContent('加载中');
  expect(screen.queryByRole('button')).toBeNull();
  v.rerender(<View busy={false} />);
  expect(screen.getByRole('status')).toHaveTextContent('没有匹配项');
  await u.click(screen.getByRole('button'));
  expect(reset).toHaveBeenCalledOnce();
});
it('localizes missing description but honors null and decorative images', () => {
  const v = render(
    <ConfigProvider locale="en-US">
      <Empty image="/tray.svg" />
    </ConfigProvider>,
  );
  expect(screen.getByRole('status')).toHaveTextContent('No data');
  expect(screen.queryByRole('img')).toBeNull();
  v.rerender(
    <Empty image={null} description={null}>
      0
    </Empty>,
  );
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByText('0')).toBeVisible();
});
it('supports last-line and per-line widths, bounded rows and no nested controls', () => {
  const v = render(<Skeleton avatar title={false} paragraph={{ rows: 2, width: '20%' }} />);
  const parts = v.container.querySelector('.ai-skeleton-parts')!;
  expect(parts).toHaveAttribute('aria-hidden', 'true');
  expect(parts.querySelectorAll('.ai-skeleton-lines > span')).toHaveLength(2);
  expect(parts.querySelector('.ai-skeleton-lines > span:last-child')).toHaveStyle('width:20%');
  v.rerender(<Skeleton title={false} paragraph={{ rows: 2, width: [60, '50%'] }} />);
  expect(parts.querySelector('.ai-skeleton-lines > span')).toHaveStyle('width:60px');
  expect(() => renderToStaticMarkup(<Skeleton paragraph={{ rows: 50000 }} />)).toThrow(
    RangeError,
  );
});
