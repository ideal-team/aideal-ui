import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider, Splitter } from '../src';
it('uses logical increments and clamps both ends', async () => {
  const u = userEvent.setup();
  render(
    <ConfigProvider direction="rtl">
      <Splitter label="调整文字" defaultSize={49} min={25} max={70}>
        <div>A</div>
        <div>B</div>
      </Splitter>
    </ConfigProvider>,
  );
  const bar = screen.getByRole('separator', { name: '调整文字' });
  await u.tab();
  expect(bar).toHaveFocus();
  await u.keyboard('{ArrowRight}');
  expect(bar).toHaveAttribute('aria-valuenow', '44');
  await u.keyboard('{Home}{ArrowRight}');
  expect(bar).toHaveAttribute('aria-valuenow', '25');
  await u.keyboard('{End}{ArrowLeft}');
  expect(bar).toHaveAttribute('aria-valuenow', '70');
});
it('does not change the accepted value in controlled mode', () => {
  const fn = vi.fn();
  render(
    <Splitter label="上下" size={30} layout="vertical" onResize={fn}>
      A<span>B</span>
    </Splitter>,
  );
  const bar = screen.getByRole('separator');
  expect(bar).toHaveAttribute('aria-orientation', 'horizontal');
  fireEvent.keyDown(bar, { key: 'ArrowDown' });
  expect(fn).toHaveBeenCalledWith(35);
  expect(bar).toHaveAttribute('aria-valuenow', '30');
});
it('subtracts the handle from available width and ignores other pointers and duplicate completions', () => {
  const commit = vi.fn();
  render(
    <Splitter label="左右" onResizeEnd={commit}>
      <span>A</span>
      <span>B</span>
    </Splitter>,
  );
  const bar = screen.getByRole('separator');
  bar.getBoundingClientRect = () => new DOMRect(100, 0, 20, 200);
  bar.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 220, 200);
  bar.setPointerCapture = vi.fn();
  function pointer(event: string, x: number, id: number) {
    const e = new MouseEvent(event, { bubbles: true, clientX: x });
    Object.defineProperty(e, 'pointerId', { value: id });
    fireEvent(bar, e);
  }
  pointer('pointerdown', 110, 1);
  pointer('pointermove', 150, 2);
  expect(bar).toHaveAttribute('aria-valuenow', '50');
  pointer('pointermove', 150, 1);
  expect(bar).toHaveAttribute('aria-valuenow', '70');
  pointer('pointerup', 150, 1);
  pointer('lostpointercapture', 150, 1);
  expect(commit).toHaveBeenCalledExactlyOnceWith(70);
});
