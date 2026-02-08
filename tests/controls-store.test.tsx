import { act, render, screen } from '@testing-library/react';
import { createFormStore, useFormField } from '../src';

describe('form store', () => {
  it('renders only affected consumers, with stable snapshots and a silent no-op', () => {
    const form = createFormStore({ to: '', note: 'hello' });
    const changed = vi.fn();
    const off = form.subscribe('to', changed);
    const renders = { to: 0, note: 0 };
    function View({ name }: { name: 'to' | 'note' }) {
      const { value } = useFormField(form, name);
      renders[name]++;
      return <span>{value}</span>;
    }
    const initial = form.getFieldsValue();
    render(
      <>
        <View name="to" />
        <View name="note" />
      </>,
    );
    act(() => {
      form.setFieldValue('to', 'A');
      form.setFieldValue('to', 'A');
    });
    expect(screen.getByText('A')).toBeVisible();
    expect(renders).toEqual({ to: 2, note: 1 });
    expect(initial.to).toBe('');
    expect(changed).toHaveBeenCalledTimes(1);
    off();
    act(() => form.resetFields());
    expect(form.getFieldsValue()).toBe(initial);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('does not let a late validation overwrite current results', async () => {
    const form = createFormStore({ name: 'old' });
    let finish!: (message: string) => void;
    const previous = form.validateFields({
      name: () =>
        new Promise<string>((done) => {
          finish = done;
        }),
    });
    form.setFieldValue('name', 'new');
    const latest = await form.validateFields({ name: () => undefined });
    finish('已占用');
    expect(await previous).toEqual({ status: 'stale' });
    expect(latest).toEqual({ status: 'valid', values: { name: 'new' } });
    expect(form.getFieldError('name')).toBeUndefined();
  });

  it('aborts network work on reset, reports real failures, clears dependent errors on edit', async () => {
    const form = createFormStore({ a: 0, b: 1 });
    const request = form.validateFields({
      a: (_, __, signal) =>
        new Promise<string>((_, reject) => {
          signal.addEventListener('abort', () => reject(Error('aborted')));
        }),
    });
    form.resetFields();
    expect(await request).toEqual({ status: 'stale' });
    await expect(
      form.validateFields({
        a: () => {
          throw Error('network');
        },
      }),
    ).rejects.toThrow('network');
    expect(
      await form.validateFields({
        b: (b, { a }) => (a === b ? undefined : '不同'),
      }),
    ).toEqual({ status: 'invalid', errors: { b: '不同' } });
    form.setFieldValue('a', 1);
    expect(form.getFieldError('b')).toBeUndefined();
  });

  it('rejects missing fields and preserves key-specific value types', () => {
    const form = createFormStore({ count: 0 });
    // @ts-expect-error names must exist at initialization
    expect(() => form.setFieldValue('missing', 1)).toThrow('Unknown form field');
    if (false) {
      // @ts-expect-error count is a number
      form.setFieldValue('count', '1');
    }
  });
});
