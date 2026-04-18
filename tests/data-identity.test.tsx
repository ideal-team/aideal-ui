import { render, screen, fireEvent } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar, Badge, ConfigProvider } from '../src';

it('resets failed state on source changes and preserves the accessible name', () => {
  const onError = vi.fn();
  const { rerender, container } = render(
    <Avatar src="a.png" alt="王同学" onError={onError}>
      王
    </Avatar>,
  );
  fireEvent.error(container.querySelector('img')!);
  expect(screen.getByRole('img', { name: '王同学' })).toHaveTextContent('王');
  expect(onError).toHaveBeenCalledOnce();
  rerender(
    <Avatar src="b.png" alt="李同学">
      李
    </Avatar>,
  );
  expect(container.querySelector('img')).toHaveAttribute('src', 'b.png');
  rerender(
    <Avatar src="a.png" alt="王同学">
      王
    </Avatar>,
  );
  expect(container.querySelector('img')).toHaveAttribute('src', 'a.png');
});
it('handles decorative avatars, inherited size, and an icon fallback', () => {
  render(
    <ConfigProvider size="small">
      <Avatar alt="" icon="★">
        张
      </Avatar>
    </ConfigProvider>,
  );
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByText('★').parentElement).toHaveStyle({ inlineSize: '24px' });
});
it('preserves the wrapped control and exposes the actual count while visually capping it', () => {
  render(
    <Badge count={120} label="120 条未读">
      <button>通知</button>
    </Badge>,
  );
  expect(screen.getByRole('button', { name: '通知' })).toBeEnabled();
  expect(screen.getByRole('img', { name: '120 条未读' })).toHaveTextContent('99+');
});
it('keeps dot and zero behavior deterministic', () => {
  const { rerender } = render(<Badge count={0} dot />);
  expect(screen.queryByRole('img')).toBeNull();
  rerender(<Badge count={0} dot showZero />);
  expect(screen.getByRole('img')).toHaveTextContent('0');
  rerender(<Badge dot />);
  expect(screen.getByRole('img', { name: '有新消息' })).toHaveAttribute('data-dot', 'true');
  expect(() => renderToStaticMarkup(<Badge count={-1} />)).toThrow(RangeError);
});
