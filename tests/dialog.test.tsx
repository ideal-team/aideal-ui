import { render, fireEvent, screen } from '@testing-library/react';
import { Modal, Drawer } from '../src';
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
    this.querySelector('button')?.focus();
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
test('requests closure, waits for confirmation, restores focus', () => {
  const cancel = vi.fn();
  const v = render(<button>start</button>);
  const start = screen.getByRole('button');
  start.focus();
  const tree = (open: boolean) => (
    <>
      <button>start</button>
      <Modal open={open} title="确认" onCancel={cancel}>
        正文
      </Modal>
    </>
  );
  // Keep the trigger mounted across the whole transaction.
  v.rerender(tree(false));
  screen.getByRole('button', { name: 'start' }).focus();
  v.rerender(tree(true));
  const dialog = screen.getByRole('dialog', { name: '确认' });
  fireEvent.click(screen.getByText('正文'));
  expect(cancel).not.toHaveBeenCalled();
  expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(false);
  expect(cancel).toHaveBeenCalledOnce();
  expect(dialog).toHaveAttribute('open');
  v.rerender(tree(false));
  expect(screen.getByText('start')).toHaveFocus();
});
test('drawer respects mask and unmount policy', () => {
  const close = vi.fn();
  const v = render(
    <Drawer open title="筛选" maskClosable={false} onClose={close}>
      data
    </Drawer>,
  );
  fireEvent.click(screen.getByRole('dialog'));
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '关闭' }));
  expect(close).toHaveBeenCalledOnce();
  v.rerender(
    <Drawer open={false} title="筛选" destroyOnClose onClose={close}>
      data
    </Drawer>,
  );
  expect(screen.queryByText('data')).toBeNull();
});
test('only the targeted layer owns a cancel request', () => {
  const outer = vi.fn(),
    inner = vi.fn();
  render(
    <Drawer open title="订单" onClose={outer}>
      <Modal open title="确认" onCancel={inner}>
        退款
      </Modal>
    </Drawer>,
  );
  const dlg = screen.getByRole('dialog', { name: '确认' });
  fireEvent(dlg, new Event('cancel', { cancelable: true }));
  expect(inner).toHaveBeenCalledOnce();
  expect(outer).not.toHaveBeenCalled();
});
