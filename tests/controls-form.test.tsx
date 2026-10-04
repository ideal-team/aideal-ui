import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createFormStore, Form, FormItem, Input, Switch } from '../src';

describe('Form', () => {
  it('links hint, error, label and native control, then submits a typed snapshot', async () => {
    const user = userEvent.setup();
    const form = createFormStore({ name: '', notify: false });
    const finish = vi.fn(),
      invalid = vi.fn();
    render(
      <Form
        form={form}
        rules={{ name: (v) => (v.trim() ? undefined : '请填写姓名') }}
        onFinish={finish}
        onFinishFailed={invalid}
      >
        <Form.Item form={form} name="name" label="姓名" hint="汉字或拼音" required>
          {({ control, value, setValue }) => (
            <Input {...control} value={value} onValueChange={setValue} />
          )}
        </Form.Item>
        <FormItem form={form} name="notify" label="提醒">
          {({ control, value, setValue }) => (
            <Switch {...control} checked={value} onChange={setValue} />
          )}
        </FormItem>
        <button>保存</button>
        <button type="reset">重置</button>
      </Form>,
    );
    const submit = screen.getByText('保存');
    await user.click(submit);
    const name = screen.getByRole('textbox', { name: '姓名' });
    expect(name).toBeInvalid();
    expect(name).toHaveAccessibleDescription('汉字或拼音 请填写姓名');
    expect(invalid).toHaveBeenCalledWith({ name: '请填写姓名' });
    expect(finish).not.toHaveBeenCalled();
    await user.type(name, '张');
    const toggle = screen.getByRole<HTMLInputElement>('switch', { name: '提醒' });
    expect(toggle.labels).toHaveLength(1);
    await user.click(screen.getByText('提醒'));
    expect(toggle).toBeChecked();
    expect(name).toHaveAccessibleDescription('汉字或拼音');
    await user.click(submit);
    expect(finish).toHaveBeenCalledExactlyOnceWith({
      name: '张',
      notify: true,
    });
    await user.click(screen.getByText('重置'));
    expect(name).toHaveValue('');
    expect(screen.getByRole('switch')).not.toBeChecked();
  });
  it('locks synchronously through persistence, then unlocks on rejection', async () => {
    const form = createFormStore({ id: 0 });
    let fail!: (error: Error) => void;
    const finish = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          fail = reject;
        }),
    );
    const error = vi.fn();
    render(<Form aria-label="编辑" form={form} onFinish={finish} onError={error} />);
    const element = screen.getByRole('form');
    await act(async () => {
      fireEvent.submit(element);
      fireEvent.submit(element);
    });
    fireEvent.submit(element);
    expect(finish).toHaveBeenCalledTimes(1);
    expect(element).toHaveAttribute('aria-busy', 'true');
    await act(async () => fail(Error('network')));
    expect(element).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByRole('alert')).toBeVisible();
    expect(error).toHaveBeenCalledOnce();
  });
  it('allows cancellation of reset and invalidates validation when an input changes', async () => {
    const form = createFormStore({ id: 0 });
    const finish = vi.fn();
    let done!: () => void;
    render(
      <Form
        aria-label="编辑"
        form={form}
        onFinish={finish}
        onReset={(e) => e.preventDefault()}
        rules={{
          id: () =>
            new Promise<undefined>((resolve) => {
              done = () => resolve(undefined);
            }),
        }}
      />,
    );
    const element = screen.getByRole('form');
    fireEvent.submit(element);
    form.setFieldValue('id', 1);
    await act(async () => {
      fireEvent.reset(element);
      done();
    });
    expect(finish).not.toHaveBeenCalled();
    expect(form.getFieldValue('id')).toBe(1);
  });
});
