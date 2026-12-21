import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Watermark, QRCode } from '../src';
it('isolates repeated SVG pattern names and renders supplied content only as text', () => {
  const v = render(
    <>
      <Watermark content="<img src=x>">A</Watermark>
      <Watermark content="B">C</Watermark>
    </>,
  );
  const patterns = v.container.querySelectorAll('pattern');
  expect(patterns).toHaveLength(2);
  expect(patterns[0].id).not.toBe(patterns[1].id);
  expect(v.container.querySelector('img')).toBeNull();
  expect(v.container.querySelector('text')).toHaveTextContent('<img src=x>');
  expect(v.container.querySelector('rect')).toHaveAttribute(
    'fill',
    'url(#' + patterns[0].id + ')',
  );
});
it('encodes an active value, removes an expired code and requests refresh', async () => {
  const u = userEvent.setup(),
    refresh = vi.fn();
  const v = render(<QRCode label="入口" value="A" />);
  const svg = screen.getByRole('img', { name: '入口' });
  const shape = svg.querySelectorAll('path')[1]?.getAttribute('d');
  expect(shape).toBeTruthy();
  v.rerender(<QRCode label="入口" value="B" />);
  expect(svg.querySelectorAll('path')[1].getAttribute('d')).not.toBe(shape);
  v.rerender(<QRCode label="入口" value="B" status="expired" onRefresh={refresh} />);
  expect(v.container.querySelector('svg')).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent('已过期');
  await u.click(screen.getByText('刷新'));
  expect(refresh).toHaveBeenCalledOnce();
});
it('allows empty loading values but caps active payloads by encoded bytes', () => {
  expect(renderToStaticMarkup(<QRCode label="入口" value="" status="loading" />)).toContain(
    '加载中',
  );
  expect(() => renderToStaticMarkup(<QRCode label="入口" value={'仓'.repeat(301)} />)).toThrow(
    RangeError,
  );
});
