import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Form, FormList, Input, createFormStore, useFormField, ConfigProvider } from '../src';

type Address = { id: number; street: string };
const first = { id: 1, street: '胜利路' };
const second = { id: 2, street: '新港路' };
const initial = Object.freeze([Object.freeze(first), Object.freeze(second)]);
const create = () => ({ id: 3, street: '' });
function setup() {
  const form = createFormStore<{ addresses: readonly Address[] }>({ addresses: initial });
  const finish = vi.fn();
  function Editor() {
    const { value, setValue, error } = useFormField(form, 'addresses');
    return (
      <Form.List value={value} onChange={setValue} create={create} label="地址" error={error}>
        {({ item, index, inputId, update }) => (
          <>
            <label htmlFor={inputId}>地址 {index + 1}</label>
            <Input
              id={inputId}
              value={item.street}
              onValueChange={(street) => update({ ...item, street })}
            />
          </>
        )}
      </Form.List>
    );
  }
  render(
    <Form
      form={form}
      onFinish={finish}
      rules={{
        addresses: (rows) =>
          rows.length && rows.every((row) => row.street.trim()) ? undefined : '请补全地址',
      }}
    >
      <Editor />
      <button>保存</button>
      <button type="reset">重置</button>
    </Form>,
  );
  return { form, finish, user: userEvent.setup() };
}
it('moves the same labelled input, preserves other references and submits the edited order', async () => {
  const { user, form, finish } = setup();
  const input = screen.getByLabelText('地址 2');
  const id = input.id;
  await user.click(screen.getByRole('button', { name: '上移第 2 项' }));
  expect(screen.getByLabelText('地址 1')).toBe(input);
  expect(input.id).toBe(id);
  expect(input).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('第 2 项已移至第 1 项');
  expect(form.getFieldValue('addresses')[0]).toBe(second);
  expect(form.getFieldValue('addresses')[1]).toBe(first);
  await user.keyboard('北');
  expect(form.getFieldValue('addresses')[0]).toEqual({ id: 2, street: '新港路北' });
  expect(form.getFieldValue('addresses')[1]).toBe(first);
  expect(finish).not.toHaveBeenCalled();
  await user.click(screen.getByText('保存'));
  expect(finish).toHaveBeenCalledExactlyOnceWith({
    addresses: [{ id: 2, street: '新港路北' }, first],
  });
  await user.click(screen.getByText('重置'));
  expect(form.getFieldValue('addresses')).toBe(initial);
  expect(screen.getByLabelText('地址 2')).toHaveValue('新港路');
});
it('focuses new, next and previous entries, finally the add action; validation stays on the group', async () => {
  const { user, finish } = setup();
  await user.click(screen.getByText('添加地址'));
  const added = screen.getByLabelText('地址 3');
  expect(added).toHaveFocus();
  await user.click(screen.getByText('保存'));
  expect(screen.getByRole('group', { name: '地址' })).toHaveAccessibleDescription('请补全地址');
  expect(finish).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: '删除第 2 项' }));
  expect(added).toHaveFocus();
  expect(screen.queryByRole('alert')).toBeNull();
  await user.click(screen.getByRole('button', { name: '删除第 2 项' }));
  expect(screen.getByLabelText('地址 1')).toHaveFocus();
  await user.click(screen.getByRole('button', { name: '删除第 1 项' }));
  expect(screen.getByText('添加地址')).toHaveFocus();
});
it('expires a refused focus request before an unrelated parent render', async () => {
  const user = userEvent.setup(),
    request = vi.fn();
  function list(value: readonly Address[]) {
    return (
      <FormList value={value} label="地址" onChange={request} create={create}>
        {({ item }) => <input aria-label={item.street} defaultValue={item.street} />}
      </FormList>
    );
  }
  const v = render(list(initial));
  const down = screen.getByRole('button', { name: '下移第 1 项' });
  await user.click(down);
  expect(request).toHaveBeenCalledWith([second, first]);
  expect(down).toHaveFocus();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  const field = screen.getByLabelText('胜利路');
  field.focus();
  v.rerender(list([second, first]));
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  expect(screen.getByLabelText('胜利路')).toBe(field);
});
it('rejects duplicate keys, respects inherited disabled and handles numeric and text ids independently', () => {
  expect(() =>
    renderToStaticMarkup(
      <FormList value={[first, first]} label="地址" create={create} onChange={() => {}}>
        {() => null}
      </FormList>,
    ),
  ).toThrow('Duplicate FormList id');
  const changed = vi.fn();
  render(
    <ConfigProvider disabled locale="en-US">
      <FormList
        label="Stops"
        value={[{ id: 0 }, { id: '0' }]}
        create={() => ({ id: 2 })}
        onChange={changed}
      >
        {({ item }) => <input aria-label={'#' + item.id} />}
      </FormList>
    </ConfigProvider>,
  );
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.getByText('Add Stops')).toBeDisabled();
  expect(screen.getAllByRole('textbox')[0]).toBeDisabled();
  fireEvent.click(screen.getByText('Add Stops'));
  expect(changed).not.toHaveBeenCalled();
});
