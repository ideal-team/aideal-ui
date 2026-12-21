import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Radio, RadioGroup } from '../src';

describe('Radio', () => {
  it('keeps auto-named groups apart, even with the same options', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Radio.Group legend="上午" options={['A', 'B']} defaultValue="A" />
        <Radio.Group legend="下午" options={['A', 'B']} defaultValue="A" />
      </>,
    );
    const [a, b] = ['上午', '下午'].map((name) =>
      within(screen.getByRole('radiogroup', { name })).getAllByRole<HTMLInputElement>('radio'),
    );
    expect(a[0].name).toBeTruthy();
    expect(a[0].name).toBe(a[1].name);
    expect(a[0].name).not.toBe(b[0].name);
    await user.click(a[1]);
    expect(a[0]).not.toBeChecked();
    expect(a[1]).toBeChecked();
    expect(b[0]).toBeChecked();
  });

  it('submits zero as a string, reports it as a number and restores the original selection', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <form aria-label="发货">
        <RadioGroup
          name="speed"
          optionType="button"
          legend="速度"
          options={[1, 0]}
          defaultValue={1}
          onChange={change}
        />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    await user.click(screen.getByLabelText('0'));
    await user.click(screen.getByLabelText('0'));
    expect(change).toHaveBeenCalledExactlyOnceWith(0);
    expect(new FormData(form).get('speed')).toBe('0');
    await act(async () => form.reset());
    expect(new FormData(form).get('speed')).toBe('1');
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('allows an explicitly empty required group to reject user edits', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <RadioGroup
        required
        aria-label="配送"
        value={null}
        defaultValue="A"
        options={['A', { value: 'B', label: 'B', disabled: true }]}
        onChange={change}
      />,
    );
    await user.click(screen.getByLabelText('B'));
    await user.click(screen.getByLabelText('A'));
    expect(change).toHaveBeenCalledExactlyOnceWith('A');
    expect(screen.getByLabelText('A')).not.toBeChecked();
    expect(screen.getByLabelText('A')).toBeInvalid();
  });

  it('moves selection by keyboard', async () => {
    const user = userEvent.setup();
    render(<Radio.Group legend="班次" options={['早', '晚']} defaultValue="早" />);
    await user.tab();
    expect(screen.getByLabelText('早')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByLabelText('晚')).toBeChecked();
    expect(screen.getByLabelText('晚')).toHaveFocus();
  });

  it('leaves standalone, same-name uncontrolled native inputs mutually exclusive', async () => {
    const user = userEvent.setup();
    const pair = (
      <>
        <Radio name="x" defaultChecked>
          A
        </Radio>
        <Radio name="x">B</Radio>
      </>
    );
    const { rerender } = render(pair);
    await user.click(screen.getByLabelText('B'));
    rerender(
      <>
        <Radio name="x" defaultChecked>
          A
        </Radio>
        <Radio name="x">B</Radio>
      </>,
    );
    expect(screen.getByLabelText('A')).not.toBeChecked();
    expect(screen.getByLabelText('B')).toBeChecked();
  });
});
