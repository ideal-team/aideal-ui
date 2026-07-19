import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Calendar, ConfigProvider } from '../src';
const day = (name: string) => screen.getByRole('button', { name });
it('uses one tab stop and clamps January 31, without selecting on movement', async () => {
  const u = userEvent.setup(),
    select = vi.fn(),
    panel = vi.fn();
  render(<Calendar today="2024-01-31" onChange={select} onPanelChange={panel} />);
  expect(screen.getByRole('grid').querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  day('2024-01-31').focus();
  await u.keyboard('{PageDown}');
  expect(day('2024-02-29')).toHaveFocus();
  expect(panel).toHaveBeenCalledWith('2024-02');
  expect(select).not.toHaveBeenCalled();
  await u.keyboard('{ArrowRight}{Enter}');
  expect(day('2024-03-01').closest('td')).toHaveAttribute('aria-selected', 'true');
  expect(select).toHaveBeenCalledWith('2024-03-01');
});
it('allows exploration of disabled days but prevents activation', async () => {
  const select = vi.fn(),
    u = userEvent.setup();
  render(
    <Calendar
      today="2025-05-01"
      value="2025-05-01"
      disabledDate={(d) => d.endsWith('02')}
      max="2025-05-02"
      onChange={select}
    />,
  );
  day('2025-05-01').focus();
  await u.keyboard('{ArrowRight}{Enter}');
  expect(day('2025-05-02')).toHaveFocus();
  await u.click(day('2025-05-03'));
  expect(select).not.toHaveBeenCalled();
  expect(day('2025-05-01').closest('td')).toHaveAttribute('aria-selected', 'true');
});
it('preserves year boundaries, locale and logical directions', () => {
  const v = render(
    <ConfigProvider direction="rtl" locale="en-US">
      <Calendar today="0001-01-01" />
    </ConfigProvider>,
  );
  expect(day('Previous month')).toBeDisabled();
  fireEvent.keyDown(day('0001-01-01'), { key: 'ArrowLeft' });
  expect(day('0001-01-02')).toHaveFocus();
  v.rerender(<Calendar key="last" today="9999-12-31" />);
  expect(day('下月')).toBeDisabled();
  fireEvent.keyDown(day('9999-12-31'), { key: 'ArrowRight' });
  expect(day('9999-12-31')).toHaveAttribute('tabindex', '0');
});
