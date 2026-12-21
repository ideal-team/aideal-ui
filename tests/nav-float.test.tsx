import { createRef } from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { FloatButton, BackTop } from '../src/navigation/FloatButton';
import { ConfigProvider } from '../src/theme';
it('respects naming, native form behavior and inherited disabled', async () => {
  const click = vi.fn(),
    submit = vi.fn((e) => e.preventDefault());
  const ui = (disabled: boolean) => (
    <ConfigProvider disabled={disabled}>
      <form onSubmit={submit}>
        <FloatButton label="反馈" icon="!" onClick={click} />
      </form>
    </ConfigProvider>
  );
  const v = render(ui(true));
  const button = screen.getByRole('button', { name: '反馈' });
  await userEvent.setup().click(button);
  expect(click).not.toHaveBeenCalled();
  v.rerender(ui(false));
  await userEvent.setup().click(button);
  expect(click).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});
it('tracks the exact threshold and respects reduced motion and focus', async () => {
  const area = document.createElement('section');
  area.scrollTo = vi.fn();
  area.scrollTop = 399;
  const heading = createRef<HTMLHeadingElement>();
  render(
    <>
      <h2 ref={heading} tabIndex={-1}>
        审核
      </h2>
      <FloatButton.BackTop target={() => area} focusTarget={() => heading.current} />
    </>,
  );
  expect(screen.queryByRole('button')).toBeNull();
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => frames.push(f));
  area.scrollTop = 400;
  fireEvent.scroll(area);
  act(() => frames[0](0));
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  try {
    await userEvent.setup().click(screen.getByRole('button', { name: '回到顶部' }));
    expect(heading.current).toHaveFocus();
    expect(area.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
    area.scrollTop = 0;
    fireEvent.scroll(area);
    act(() => frames.at(-1)!(1));
    expect(screen.queryByRole('button')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
it('renders a zero threshold on the server, and accepts cancellation', async () => {
  const area = document.createElement('section');
  area.scrollTo = vi.fn();
  const el = (
    <BackTop visibilityHeight={0} target={() => area} onClick={(e) => e.preventDefault()} />
  );
  expect(renderToString(el)).toContain('回到顶部');
  render(el);
  await userEvent.setup().click(screen.getByRole('button'));
  expect(area.scrollTo).not.toHaveBeenCalled();
});
