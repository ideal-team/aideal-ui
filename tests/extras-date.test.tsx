import { render, fireEvent, screen, act } from '@testing-library/react';
import { DatePicker, RangePicker, ConfigProvider, TimePicker } from '../src';
it('constrains partial intervals and submits both native fields under distinct names', async () => {
  const changed = vi.fn();
  const view = render(
    <form>
      <DatePicker.RangePicker
        defaultValue={['2025-06-01', null]}
        names={['from', 'to']}
        onChange={changed}
      />
    </form>,
  );
  const end = screen.getByLabelText('结束日期');
  expect(end).toHaveAttribute('min', '2025-06-01');
  fireEvent.change(end, { target: { value: '2025-05-31' } });
  expect(changed).not.toHaveBeenCalled();
  fireEvent.change(end, { target: { value: '2025-06-08' } });
  expect(changed).toHaveBeenCalledWith(['2025-06-01', '2025-06-08']);
  expect(screen.getByLabelText('开始日期')).toHaveAttribute('max', '2025-06-08');
  const form = view.container.querySelector('form')!;
  expect(Object.fromEntries(new FormData(form))).toEqual({
    from: '2025-06-01',
    to: '2025-06-08',
  });
  await act(async () => form.reset());
  expect(end).toHaveValue('');
  expect(screen.getByLabelText('开始日期')).toHaveAttribute('max', '9999-12-31');
});
it('supports explicit overrides, rejects changes in controlled mode and clears to null', () => {
  const changed = vi.fn();
  render(
    <ConfigProvider disabled locale="en-US">
      <RangePicker />
      <TimePicker
        aria-label="time"
        disabled={false}
        value="08:01:30"
        showSecond
        onChange={changed}
      />
    </ConfigProvider>,
  );
  expect(screen.getByLabelText('Start date')).toBeDisabled();
  const el = screen.getByLabelText('time');
  expect(el).toHaveAttribute('step', '1');
  fireEvent.change(el, { target: { value: '' } });
  expect(changed).toHaveBeenCalledWith(null);
  expect(el).toHaveValue('08:01:30');
});
