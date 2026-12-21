import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Rate } from '../src';
test('hover previews a lower score but keeps submission intact', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  const { container } = render(
    <form>
      <Rate name="stars" defaultValue={5} tooltips={['差', '一般', '还行']} onChange={change} />
    </form>,
  );
  const fifth = screen.getByRole('radio', { name: '5 星' });
  const third = screen.getByRole('radio', { name: '3 星 · 还行' });
  await user.hover(third);
  expect(fifth.closest('label')?.parentElement).not.toHaveAttribute('data-active');
  expect(fifth).toBeChecked();
  expect(new FormData(container.querySelector('form')!).get('stars')).toBe('5');
  await user.unhover(third);
  expect(fifth.closest('label')?.parentElement).toHaveAttribute('data-active');
  expect(change).not.toHaveBeenCalled();
});
test('arrow navigation, clear, required and reset use radio semantics', async () => {
  const u = userEvent.setup(),
    change = vi.fn();
  render(
    <form>
      <Rate count={3} defaultValue={1} onChange={change} required legend="服务" />
      <button type="reset">重置</button>
    </form>,
  );
  await u.tab();
  await u.keyboard('{ArrowRight}');
  expect(change).toHaveBeenCalledWith(2);
  await u.click(screen.getByText('清除评分'));
  expect(change).toHaveBeenCalledWith(0);
  expect(screen.getByLabelText('1 星')).toBeInvalid();
  await u.click(screen.getByText('重置'));
  expect(screen.getByLabelText('1 星')).toBeChecked();
});
test('controlled score stays unchanged until accepted', async () => {
  const change = vi.fn();
  render(<Rate value={3} onChange={change} />);
  await userEvent.setup().click(screen.getByLabelText('1 星'));
  expect(change).toHaveBeenCalledWith(1);
  expect(screen.getByLabelText('3 星')).toBeChecked();
});
