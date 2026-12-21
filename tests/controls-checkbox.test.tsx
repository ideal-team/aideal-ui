import * as React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox, CheckboxGroup } from '../src';

describe('Checkbox', () => {
  it('exposes the real input, labels the control and preserves a rejected mixed state', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    const ref = React.createRef<HTMLInputElement>();
    render(
      <Checkbox ref={ref} checked={false} indeterminate onCheckedChange={onCheckedChange}>
        全部
      </Checkbox>,
    );
    const field = screen.getByRole('checkbox', { name: '全部' });
    expect(field).toBe(ref.current);
    expect(field).toBePartiallyChecked();
    await user.click(screen.getByText('全部'));
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(field).not.toBeChecked();
    expect(field).toBePartiallyChecked();
  });

  it('uses previous selection order, preserves absent IDs and submits successful controls only', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const frozen = Object.freeze([9, 2]);
    render(
      <form aria-label="设置">
        <Checkbox.Group
          legend="渠道"
          name="channel"
          options={[0, { label: '邮件', value: 2, disabled: true }, 3]}
          defaultValue={frozen}
          onChange={onChange}
        />
      </form>,
    );
    expect(screen.getByRole('group', { name: '渠道' })).toBeVisible();
    await user.click(screen.getByLabelText('邮件'));
    await user.click(screen.getByLabelText('0'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith([9, 2, 0]);
    expect(new FormData(screen.getByRole<HTMLFormElement>('form')).getAll('channel')).toEqual([
      '0',
    ]);
    await user.click(screen.getByLabelText('0'));
    expect(onChange).toHaveBeenLastCalledWith([9, 2]);
  });

  it('honors a cancelled external reset, then restores uncontrolled and controlled values silently', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const demo = (checked: boolean) => (
      <>
        <form id="prefs" aria-label="设置" />
        <CheckboxGroup form="prefs" options={['a', 'b']} defaultValue={['a']} onChange={change} />
        <Checkbox form="prefs" checked={checked}>
          c
        </Checkbox>
      </>
    );
    const { rerender } = render(demo(false));
    rerender(demo(true));
    await user.click(screen.getByLabelText('b'));
    const form = screen.getByRole<HTMLFormElement>('form');
    form.addEventListener('reset', (event) => event.preventDefault(), {
      once: true,
    });
    await act(async () => form.reset());
    expect(screen.getByLabelText('b')).toBeChecked();
    await act(async () => form.reset());
    expect(screen.getByLabelText('a')).toBeChecked();
    expect(screen.getByLabelText('b')).not.toBeChecked();
    expect(screen.getByLabelText('c')).toBeChecked();
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('supports Space and does not let readOnly change', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <>
        <Checkbox onChange={change}>A</Checkbox>
        <Checkbox readOnly>B</Checkbox>
      </>,
    );
    await user.tab();
    await user.keyboard('[Space]');
    expect(screen.getByLabelText('A')).toBeChecked();
    expect(change).toHaveBeenCalledTimes(1);
    await user.click(screen.getByLabelText('B'));
    expect(screen.getByLabelText('B')).not.toBeChecked();
  });
});
