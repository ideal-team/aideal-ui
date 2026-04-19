import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Statistic, Progress, ConfigProvider } from '../src';
it('renders bigint without converting to a double and substitutes part separators', () => {
  render(
    <Statistic
      title="金额"
      value={9007199254740993n}
      precision={2}
      groupSeparator=" "
      decimalSeparator=","
    />,
  );
  expect(screen.getByText('9 007 199 254 740 993,00')).toBeVisible();
});
it('rounds only for presentation and avoids formatting during a load', () => {
  const fmt = vi.fn();
  const v = render(<Statistic title="单价" value={3.1415} loading formatter={fmt} />);
  expect(fmt).not.toHaveBeenCalled();
  v.rerender(<Statistic title="单价" value={3.1415} precision={3} />);
  expect(screen.getByText('3.142')).toBeVisible();
  expect(() =>
    renderToStaticMarkup(<Statistic value={1} title="负精度" precision={-1} />),
  ).toThrow(RangeError);
});
it('separates zero, pending and clamped error amounts', () => {
  const v = render(<Progress label="导入" />);
  const bar = screen.getByRole('progressbar', { name: '导入' });
  expect(bar).not.toHaveAttribute('aria-valuenow');
  v.rerender(<Progress label="导入" percent={0} />);
  expect(bar).toHaveAttribute('aria-valuenow', '0');
  v.rerender(<Progress label="导入" percent={101} status="exception" showInfo={false} />);
  expect(bar).toHaveAttribute('aria-valuenow', '100');
  expect(bar).toHaveAttribute('aria-valuetext', '100% · 失败');
  expect(screen.getByText('失败')).toBeVisible();
});
it('passes clamped value to the formatter and rejects NaN', () => {
  render(
    <ConfigProvider locale="en-US">
      <Progress label="Sync" percent={-2} format={(p) => p + ' jobs'} />
    </ConfigProvider>,
  );
  expect(screen.getByText('0 jobs')).toBeVisible();
  expect(() => renderToStaticMarkup(<Progress label="Sync" percent={NaN} />)).toThrow(RangeError);
});
it('never reports a pending caption for terminal states', () => {
  const v = render(<Progress label="同步" status="exception" />);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '失败');
  v.rerender(<Progress label="同步" status="success" />);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
});
