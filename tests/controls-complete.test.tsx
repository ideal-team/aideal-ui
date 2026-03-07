import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AutoComplete } from '../src';
const options = [{ value: 'a', disabled: true }, { value: 'ab' }, { value: 'ac' }];
test('highlights enabled suggestions, commits without submitting or moving focus', async () => {
  const user = userEvent.setup(),
    submit = vi.fn((e) => e.preventDefault()),
    search = vi.fn(),
    select = vi.fn();
  render(
    <form onSubmit={submit}>
      <AutoComplete options={options} onSelect={select} onSearch={search} />
    </form>,
  );
  const box = screen.getByRole('combobox');
  await user.type(box, 'a{ArrowDown}');
  expect(box).toHaveAttribute('aria-activedescendant', screen.getByText('ab').id);
  expect(box).toHaveValue('a');
  await user.keyboard('{Enter}');
  expect(box).toHaveValue('ab');
  expect(box).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
  expect(select).toHaveBeenCalledWith('ab', options[1]);
  expect(search).toHaveBeenCalledExactlyOnceWith('a');
});
test('composition and Escape preserve free text', async () => {
  const search = vi.fn(),
    select = vi.fn();
  render(
    <AutoComplete options={options} onSelect={select} onSearch={search} filterOption={false} />,
  );
  const box = screen.getByRole('combobox');
  fireEvent.compositionStart(box);
  fireEvent.change(box, { target: { value: '北京' } });
  fireEvent.keyDown(box, { key: 'ArrowDown' });
  fireEvent.keyDown(box, { key: 'Enter' });
  expect(search).not.toHaveBeenCalled();
  expect(select).not.toHaveBeenCalled();
  fireEvent.compositionEnd(box);
  expect(search).toHaveBeenCalledWith('北京');
  fireEvent.keyDown(box, { key: 'Escape' });
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(box).toHaveValue('北京');
});
test('refresh drops stale highlight, pointer selects and reset restores', async () => {
  const user = userEvent.setup();
  function Demo({ refresh = false }) {
    return (
      <form>
        <AutoComplete options={refresh ? options.slice(2) : options} />
        <button type="reset">重置</button>
      </form>
    );
  }
  const v = render(<Demo />);
  const box = screen.getByRole('combobox');
  await user.type(box, 'a{ArrowDown}');
  v.rerender(<Demo refresh />);
  expect(box).not.toHaveAttribute('aria-activedescendant');
  await user.click(screen.getByText('ac'));
  expect(box).toHaveValue('ac');
  await user.click(screen.getByText('重置'));
  expect(box).toHaveValue('');
});
