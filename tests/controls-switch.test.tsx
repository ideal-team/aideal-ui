import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from '../src';

describe('Switch', () => {
  it('exposes a stable accessible name, supports Space and Enter without form submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event) => event.preventDefault());
    const onChange = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Switch checkedChildren="开" unCheckedChildren="关" onChange={onChange}>
          提醒
        </Switch>
        <button>提交</button>
      </form>,
    );
    await user.tab();
    await user.keyboard('[Space]');
    expect(screen.getByRole('switch', { name: '提醒', checked: true })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('switch', { name: '提醒', checked: false })).toHaveFocus();
    expect(onChange.mock.calls.map((args) => args[0])).toEqual([true, false]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps a rejected edit off and locks only while loading', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const demo = (loading: boolean) => (
      <Switch
        aria-label="订阅"
        loading={loading}
        disabled={false}
        checked={false}
        onChange={change}
      />
    );
    const { rerender } = render(demo(false));
    const control = screen.getByRole('switch');
    await user.click(control);
    expect(control).not.toBeChecked();
    rerender(demo(true));
    expect(control).toBeDisabled();
    expect(control).toHaveAttribute('aria-busy', 'true');
    await user.click(control);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('maps arrow keys to the visual ends in RTL and respects prevented keys', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <Switch
        dir="rtl"
        aria-label="时钟"
        onChange={change}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') e.preventDefault();
        }}
      />,
    );
    await user.tab();
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowRight}');
    expect(screen.getByRole('switch')).toBeChecked();
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('participates in submission and silent reset', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <form aria-label="通知">
        <Switch name="subscribe" value="yes" defaultChecked onChange={change}>
          订阅
        </Switch>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    await user.click(screen.getByText('订阅'));
    expect(new FormData(form).has('subscribe')).toBe(false);
    await act(async () => form.reset());
    expect(new FormData(form).get('subscribe')).toBe('yes');
    expect(change).toHaveBeenCalledTimes(1);
  });
});

test('the inner label follows the input id without replacing the focused switch', async () => {
  const user = userEvent.setup();
  const page = render(<Switch id="news" aria-label="订阅" />);
  const input = screen.getByRole('switch');
  await user.tab();
  page.rerender(<Switch id="news">订阅</Switch>);
  expect(screen.getByLabelText('订阅')).toBe(input);
  expect(input).toHaveFocus();
  await user.click(screen.getByText('订阅'));
  expect(input).toBeChecked();
});
