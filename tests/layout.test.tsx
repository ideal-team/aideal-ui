import { render, screen } from '@testing-library/react';
import { Layout, Space, Row, Col, Divider, Button } from '../src';
test('zero stays visible, null has no extra separator', () => {
  const v = render(
    <Space split="·">
      <Button>取消</Button>
      {false}
      {null}
      {0}
    </Space>,
  );
  expect(v.container.textContent).toBe('取消·0');
  expect(screen.getByText('·')).toHaveAttribute('aria-hidden', 'true');
});
test('grid clamps invalid spans and carries md to lg', () => {
  render(
    <Layout>
      <Layout.Content>
        <Row gutter={[4, 8]}>
          <Col span={-1} md={12}>
            grid
          </Col>
        </Row>
        <Divider orientation="vertical" />
      </Layout.Content>
    </Layout>,
  );
  expect(screen.getByRole('main')).toContainElement(screen.getByText('grid'));
  const cell = screen.getByText('grid');
  expect(cell.style.getPropertyValue('--ai-span')).toBe('1');
  expect(cell.style.getPropertyValue('--ai-lg')).toBe('12');
  expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
});
