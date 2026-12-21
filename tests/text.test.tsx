import { render, screen, fireEvent } from '@testing-library/react';
import { Icon, Typography, Tag } from '../src';
test('decorative glyphs stay silent and informative ones have names', () => {
  render(
    <>
      <Icon />
      <Icon label="异常" />
      <Typography.Title level={3}>故障</Typography.Title>
      <Typography.Paragraph rows={2}>完整原因</Typography.Paragraph>
    </>,
  );
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(screen.getByRole('img')).toHaveAccessibleName('异常');
  expect(screen.getByRole('heading', { level: 3 })).toBeVisible();
  expect(screen.getByText('完整原因')).toHaveStyle({ overflow: 'hidden' });
});
test('disabled links and controlled removal', () => {
  const fn = vi.fn();
  render(
    <>
      <Typography.Link disabled href="#next" onClick={fn}>
        下一页
      </Typography.Link>
      <Tag onClose={fn}>退款</Tag>
    </>,
  );
  const a = screen.getByRole('link');
  fireEvent.click(a);
  expect(a).not.toHaveAttribute('href');
  expect(fn).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '移除退款' }));
  expect(fn).toHaveBeenCalledOnce();
  expect(screen.getByText('退款')).toBeVisible();
});
