import { StrictMode, useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider, Modal, Tour, type TourStep } from '../src';

const steps: TourStep[] = [
  { title: '查找订单', description: '查看当天记录' },
  { title: '发货', description: '核对配送点' },
  { title: '留存回执' },
];
const button = (name: string) => screen.getByRole('button', { name });
const cancel = (dialog: HTMLElement) =>
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
    this.querySelector('button')?.focus();
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => vi.unstubAllGlobals());

test('uncontrolled navigation, Previous and Finish use one dialog and distinct callbacks', async () => {
  const user = userEvent.setup();
  const change = vi.fn(),
    shown = vi.fn(),
    close = vi.fn(),
    finish = vi.fn();
  render(
    <StrictMode>
      <Tour
        defaultOpen
        steps={steps}
        onChange={change}
        onClose={close}
        onFinish={finish}
        onOpenChange={shown}
      />
    </StrictMode>,
  );
  const dialog = screen.getByRole('dialog', { name: '查找订单' });
  expect(dialog).toHaveAccessibleDescription('第 1 步，共 3 步 查看当天记录');
  expect(screen.getByRole('heading')).toHaveFocus();
  expect(screen.queryByRole('button', { name: '上一步' })).toBeNull();
  await user.keyboard('{ArrowLeft}{ArrowRight}');
  expect(screen.getByRole('dialog', { name: '发货' })).toBe(dialog);
  await user.click(button('上一步'));
  await user.click(button('下一步'));
  await user.keyboard('{ArrowRight}{ArrowRight}');
  expect(screen.getByRole('heading')).toHaveFocus();
  expect(change.mock.calls).toEqual([[1], [0], [1], [2]]);
  expect(finish).not.toHaveBeenCalled();
  await user.click(button('完成'));
  expect(finish).toHaveBeenCalledOnce();
  expect(close).not.toHaveBeenCalled();
  expect(shown).toHaveBeenCalledExactlyOnceWith(false);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('controlled open and current support rejection, shrinking data and a missing list', async () => {
  const user = userEvent.setup();
  const go = vi.fn(),
    toggle = vi.fn(),
    close = vi.fn(),
    stage = vi.fn();
  const view = (current: number, count = 3) => (
    <Tour
      open
      current={current}
      steps={steps.slice(0, count).map((step) => ({ ...step, onClose: stage }))}
      onChange={go}
      onOpenChange={toggle}
      onClose={close}
    />
  );
  const page = render(view(0));
  await user.click(button('下一步'));
  expect(go).toHaveBeenCalledExactlyOnceWith(1);
  expect(screen.getByRole('dialog')).toHaveAccessibleName('查找订单');
  page.rerender(view(2, 2));
  const dialog = screen.getByRole('dialog', { name: '发货' });
  expect(cancel(dialog)).toBe(false);
  expect(stage).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledExactlyOnceWith(1);
  expect(toggle).toHaveBeenCalledExactlyOnceWith(false);
  expect(dialog).toHaveAttribute('open');
  page.rerender(view(2, 0));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('nested cancel belongs to the tour, and closing restores the inner trigger', async () => {
  const user = userEvent.setup(),
    outer = vi.fn();
  function Inside() {
    const [open, set] = useState(false);
    return (
      <Modal title="订单" open onCancel={outer}>
        <button onClick={() => set(true)}>指南</button>
        <Tour open={open} steps={steps} onOpenChange={set} />
      </Modal>
    );
  }
  render(<Inside />);
  await user.click(button('指南'));
  await user.click(button('下一步'));
  cancel(screen.getByRole('dialog', { name: '发货' }));
  expect(outer).not.toHaveBeenCalled();
  expect(button('指南')).toHaveFocus();
  await user.click(button('指南'));
  expect(screen.getByRole('dialog', { name: '查找订单' })).toBeInTheDocument();
});

test('keyboard opt-out, RTL, editing and IME are independent of the close button', async () => {
  const user = userEvent.setup();
  const view = (keyboard: boolean) => (
    <ConfigProvider direction="rtl" locale="en-US" disabled>
      <Tour
        defaultOpen
        keyboard={keyboard}
        steps={[{ title: 'Start', description: <input aria-label="name" /> }, { title: 'End' }]}
      />
    </ConfigProvider>
  );
  const page = render(view(false));
  const dialog = screen.getByRole('dialog');
  await user.keyboard('{ArrowLeft}');
  expect(cancel(dialog)).toBe(false);
  expect(dialog).toHaveAccessibleName('Start');
  page.rerender(view(true));
  await user.click(screen.getByLabelText('name'));
  await user.keyboard('{ArrowLeft}');
  fireEvent.keyDown(dialog, { key: 'ArrowLeft', isComposing: true });
  expect(dialog).toHaveAccessibleName('Start');
  fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
  expect(dialog).toHaveAccessibleName('End');
  await user.click(button('Close tour'));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('placement flips at the viewport edge, follows scroll, and centers if a target disappears', async () => {
  const target = document.createElement('button');
  const host = render(<div data-testid="host" />).getByTestId('host');
  host.append(target);
  const getTarget = vi.fn(() => target);
  const anchor = vi
    .spyOn(target, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(40, window.innerHeight - 50, 80, 30));
  const page = render(
    <Tour defaultOpen steps={[{ title: '位置', target: getTarget }]} gap={{ offset: 4 }} />,
  );
  const card = document.querySelector<HTMLElement>('.ai-tour-card')!;
  const ring = document.querySelector<HTMLElement>('.ai-tour-ring')!;
  vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 240, 120));
  fireEvent(window, new Event('resize'));
  expect(card.style.left).toBe('8px');
  expect(card.style.top).toBe(window.innerHeight - 50 - 4 - 120 - 8 + 'px');
  expect(ring.style.width).toBe('88px');
  anchor.mockReturnValue(new DOMRect(200, 60, 80, 30));
  fireEvent.scroll(host);
  expect(card.style.top).toBe('102px');
  expect(card.style.left).toBe('120px');
  target.remove();
  await waitFor(() => expect(ring).toHaveAttribute('hidden'));
  expect(card.style.top).toBe((window.innerHeight - 120) / 2 + 'px');
  expect(card.style.left).toBe((window.innerWidth - 240) / 2 + 'px');
  page.unmount();
  getTarget.mockClear();
  fireEvent.scroll(host);
  fireEvent(window, new Event('resize'));
  expect(getTarget).not.toHaveBeenCalled();
});

test.each([
  [false, false],
  [true, true],
])('reduced motion overrides requested smooth scrolling (%s, %s)', (animated, reduced) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: reduced })),
  );
  const target = render(<button>anchor</button>).getByText('anchor');
  target.scrollIntoView = vi.fn();
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, window.innerHeight + 40, 50, 20),
  );
  render(
    <Tour
      defaultOpen
      animated={animated}
      mask={false}
      scrollIntoViewOptions={{ behavior: 'smooth', block: 'start' }}
      steps={[{ target, title: '滚动' }]}
    />,
  );
  expect(target.scrollIntoView).toHaveBeenCalledExactlyOnceWith({
    behavior: 'instant',
    block: 'start',
  });
  expect(screen.getByRole('dialog')).toHaveAttribute('data-animated', String(animated));
  expect(screen.getByRole('dialog')).toHaveAttribute('data-mask', 'false');
  fireEvent.scroll(window);
  expect(target.scrollIntoView).toHaveBeenCalledOnce();
});

test('restores the trigger into view after visiting a distant target', async () => {
  const user = userEvent.setup();
  const trigger = render(<button>开始</button>).getByText('开始');
  trigger.focus();
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, -200, 100, 40));
  trigger.scrollIntoView = vi.fn();
  render(<Tour defaultOpen steps={[{ title: '远处' }]} />);
  await user.click(button('完成'));
  expect(trigger).toHaveFocus();
  expect(trigger.scrollIntoView).toHaveBeenCalledExactlyOnceWith({
    block: 'nearest',
    inline: 'nearest',
    behavior: 'instant',
  });
});

test('a late-mounted target can be hidden, revealed and moved by an ancestor without resizing it', async () => {
  const host = render(<div data-testid="wall" />).getByTestId('wall');
  let target: HTMLButtonElement | null = null;
  render(<Tour defaultOpen steps={[{ title: '卡片', target: () => target }]} />);
  const ring = document.querySelector<HTMLElement>('.ai-tour-ring')!;
  expect(ring).toHaveAttribute('hidden');
  target = document.createElement('button');
  const rect = vi
    .spyOn(target, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(10, 20, 40, 50));
  host.append(target);
  await waitFor(() => expect(ring).not.toHaveAttribute('hidden'));
  target.hidden = true;
  await waitFor(() => expect(ring).toHaveAttribute('hidden'));
  target.hidden = false;
  await waitFor(() => expect(ring.style.left).toBe('4px'));
  await waitFor(() => expect(ring).not.toHaveAttribute('hidden'));
  rect.mockReturnValue(new DOMRect(100, 40, 40, 50));
  host.style.left = '90px';
  await waitFor(() => expect(ring.style.left).toBe('94px'));
});
