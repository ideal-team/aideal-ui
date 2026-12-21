import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Card, ConfigProvider, Descriptions } from '../src';

it('names each article from its own title and preserves explicit names', () => {
  render(
    <>
      <Card title={0} extra={<button>刷新</button>}>
        记录
      </Card>
      <Card title="订单" aria-label="另一笔订单">
        B
      </Card>
    </>,
  );
  expect(screen.getByRole('article', { name: '0' })).toHaveTextContent('刷新');
  expect(screen.getByRole('article', { name: '另一笔订单' })).toHaveTextContent('B');
});
it('hides stale body and actions while loading, retains header controls', () => {
  render(
    <ConfigProvider locale="en-US" size="small">
      <Card loading title="订单" extra="更新" actions={<button>退款</button>}>
        旧记录
      </Card>
    </ConfigProvider>,
  );
  const article = screen.getByRole('article');
  expect(article).toHaveAttribute('data-size', 'small');
  expect(article).toHaveAttribute('aria-busy', 'true');
  expect(article).toHaveTextContent('更新');
  expect(article).toHaveTextContent('Loading');
  expect(screen.queryByText('旧记录')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});
it('preserves zero, uses nullish placeholder, and clamps oversized spans', () => {
  render(
    <Descriptions
      column={2}
      items={[
        { key: 'a', label: '折扣', children: 0, span: 3 },
        { key: 'b', label: '备注', children: null, span: 'full' },
      ]}
    />,
  );
  expect(screen.getAllByRole('term')).toHaveLength(2);
  expect(screen.getByText('0').parentElement?.style.getPropertyValue('--ai-desc-span')).toBe('2');
  expect(screen.getByText('—').tagName).toBe('DD');
  expect(() => renderToStaticMarkup(<Descriptions column={0} items={[]} />)).toThrow(RangeError);
});
