import { fireEvent, render, screen } from '@testing-library/react';
import { Button } from '../src';
test('spacing preserves the text and name, and respects opt-out', () => {
  const ui = render(<Button>保存</Button>);
  const action = screen.getByRole('button', { name: '保存' });
  expect(action.textContent).toBe('保存');
  expect(action.firstElementChild).toHaveClass('ai-btn-cjk');
  ui.rerender(<Button autoInsertSpace={false}>保存</Button>);
  expect(action.firstElementChild).not.toHaveClass('ai-btn-cjk');
  ui.rerender(<Button type="link">保存</Button>);
  expect(action.firstElementChild).not.toHaveClass('ai-btn-cjk');
});
test('prefers iconPlacement, accepts loading artwork and locks synchronously', () => {
  const click = vi.fn();
  const ui = render(
    <Button icon="+" iconPosition="end">
      导入
    </Button>,
  );
  const button = screen.getByRole('button', { name: '导入' });
  expect(button.lastElementChild).toHaveTextContent('+');
  ui.rerender(
    <Button
      loading={{ icon: <em>…</em> }}
      iconPosition="start"
      iconPlacement="end"
      onClick={click}
    >
      导入
    </Button>,
  );
  expect(button.lastElementChild).toHaveTextContent('…');
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(click).not.toHaveBeenCalled();
  expect(button).toHaveAccessibleName('导入');
});
test('solid defaults to primary, explicit color wins; semantic slots compose with legacy label', () => {
  render(
    <Button
      variant="solid"
      classNames={{ root: 'toolbar', label: 'legacy', content: 'caption' }}
      styles={{ root: { padding: 4 }, content: { fontWeight: 600 } }}
      style={{ padding: 6 }}
    >
      支付订单
    </Button>,
  );
  const btn = screen.getByRole('button');
  expect(btn).toHaveAttribute('data-color', 'primary');
  expect(btn).toHaveClass('toolbar');
  expect(btn).toHaveStyle({ padding: '6px' });
  expect(btn.firstElementChild).toHaveClass('legacy', 'caption');
  expect(btn.firstElementChild).toHaveStyle({ fontWeight: '600' });
});
