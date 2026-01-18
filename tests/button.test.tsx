import React from 'react';
import { Button, ConfigProvider } from '../src';
import { render, fireEvent, act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
test('normal button does not submit and space activates', async () => {
  const submit = vi.fn((e) => e.preventDefault()),
    click = vi.fn();
  const ref = React.createRef<HTMLButtonElement>();
  const view = render(
    <form onSubmit={submit}>
      <Button ref={ref} onClick={click}>
        Save
      </Button>
    </form>,
  );
  ref.current!.focus();
  await userEvent.setup().keyboard(' ');
  expect(click).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
  view.rerender(
    <form onSubmit={submit}>
      <Button htmlType="submit">Save</Button>
    </form>,
  );
  fireEvent.click(screen.getByRole('button'));
  expect(submit).toHaveBeenCalledOnce();
});
test('locks immediately, cleans pending animation, ignores rerenders', () => {
  vi.useFakeTimers();
  try {
    const click = vi.fn();
    const busy = () => (
      <Button loading={{ delay: 200 }} onClick={click}>
        Save
      </Button>
    );
    const view = render(busy());
    const el = screen.getByRole('button');
    fireEvent.click(el);
    expect(click).not.toHaveBeenCalled();
    expect(el).toHaveAttribute('aria-busy', 'true');
    act(() => vi.advanceTimersByTime(150));
    view.rerender(busy());
    expect(el.querySelector('.ai-spin')).toBeNull();
    act(() => vi.advanceTimersByTime(50));
    expect(el.querySelector('.ai-spin')).toBeTruthy();
    view.rerender(<Button>Save</Button>);
    expect(el).toBeEnabled();
    view.rerender(busy());
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
test('blocked link drops navigation and typed ref', () => {
  const ref = React.createRef<HTMLAnchorElement>();
  const click = vi.fn();
  render(
    <ConfigProvider disabled>
      <Button type="primary" color="danger" variant="text" href="#pay" onClick={click} ref={ref}>
        Pay
      </Button>
    </ConfigProvider>,
  );
  const el = screen.getByRole('link');
  expect(el).toBe(ref.current);
  expect(el).not.toHaveAttribute('href');
  expect(el).toHaveAttribute('data-variant', 'text');
  expect(el).toHaveAttribute('data-color', 'danger');
  fireEvent.click(el);
  expect(click).not.toHaveBeenCalled();
});
// @ts-expect-error Anchor actions cannot submit forms
const invalid = <Button href="/cart" htmlType="submit" />;
