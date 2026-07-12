import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Cascader } from '../src';
const options = [
  { value: 'a', label: '甲区', children: [{ value: 0, label: '甲零' }] },
  { value: 'b', label: '乙区', children: [{ value: 0, label: '乙零' }] },
  { value: 0, label: '总部' },
];
const labels = ['区域', '门店'];
test('replaces the suffix even if the old child ID also exists under a new parent', async () => {
  const u = userEvent.setup(),
    change = vi.fn(),
    done = vi.fn();
  render(
    <Cascader
      legend="配送"
      required
      defaultValue={['a', 0]}
      options={options}
      labels={labels}
      onChange={change}
      onComplete={done}
    />,
  );
  await u.selectOptions(screen.getByLabelText('区域'), screen.getByText('乙区'));
  expect(change).toHaveBeenCalledWith(['b'], [options[1]]);
  expect(done).not.toHaveBeenCalled();
  expect(screen.getByLabelText('门店')).toBeInvalid();
  await u.selectOptions(screen.getByLabelText('门店'), screen.getByText('乙零'));
  expect(done).toHaveBeenCalledWith(['b', 0], [options[1], options[1].children![0]]);
});
test('shorter path, reset and clear do not submit stale children', async () => {
  const u = userEvent.setup(),
    done = vi.fn(),
    change = vi.fn();
  render(
    <form>
      <Cascader
        legend="配送"
        defaultValue={['a', 0]}
        options={options}
        labels={labels}
        onChange={change}
        onComplete={done}
      />
      <button type="reset">重置</button>
    </form>,
  );
  await u.selectOptions(screen.getByLabelText('区域'), screen.getByText('总部'));
  expect(screen.queryByLabelText('门店')).toBeNull();
  expect(done).toHaveBeenCalledWith([0], [options[2]]);
  await u.click(screen.getByText('重置'));
  expect(screen.getByLabelText('门店')).toHaveDisplayValue('甲零');
  await u.selectOptions(screen.getByLabelText('区域'), '');
  expect(change).toHaveBeenLastCalledWith([], []);
  expect(done).toHaveBeenCalledTimes(1);
});
test('controlled parent rejects changes and restores a lazy branch on refresh', async () => {
  const u = userEvent.setup(),
    choose = vi.fn();
  const demo = (data: typeof options) => (
    <Cascader legend="配送" value={['a', 0]} labels={labels} options={data} onChange={choose} />
  );
  const view = render(demo(options.slice(1)));
  expect(screen.getByLabelText('区域')).toHaveValue('');
  view.rerender(demo(options));
  await u.selectOptions(screen.getByLabelText('区域'), screen.getByText('乙区'));
  expect(choose).toHaveBeenCalledOnce();
  expect(screen.getByLabelText('门店')).toHaveDisplayValue('甲零');
});
