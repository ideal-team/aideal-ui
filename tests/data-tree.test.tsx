import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { Tree } from '../src';

const props = {
  'aria-label': '目录',
  treeData: [
    {
      key: 0,
      title: 'Orders',
      children: [
        { key: 1, title: 'A' },
        { key: 2, title: 'B' },
        { key: 3, title: 'C', disabled: true },
      ],
    },
    { key: 4, title: 'Warehouse' },
  ],
};
const row = (name: string) => screen.getByRole('treeitem', { name });
const active = (name: string) =>
  expect(screen.getByRole('tree')).toHaveAttribute('aria-activedescendant', row(name).id);

it('moves focus independently of single selection, respects collapsed branches and typeahead', async () => {
  const user = userEvent.setup();
  render(<Tree {...props} />);
  await user.tab();
  active('Orders');
  await user.keyboard('{ArrowDown}');
  active('Warehouse');
  await user.keyboard('{Home}{ArrowRight}{ArrowRight}{Enter}');
  active('A');
  expect(row('A')).toHaveAttribute('aria-selected', 'true');
  await user.keyboard('{ArrowLeft}{ArrowLeft}');
  active('Orders');
  expect(row('Orders')).toHaveAttribute('aria-expanded', 'false');
  await user.keyboard('w');
  active('Warehouse');
});

it('checks collapsed children, keeps disabled keys separate and clears ancestors on partial uncheck', async () => {
  const user = userEvent.setup(),
    onCheck = vi.fn();
  render(<Tree {...props} checkable onCheck={onCheck} />);
  await user.click(screen.getByText('Orders'));
  expect(onCheck).toHaveBeenCalledWith(
    [0, 1, 2],
    expect.objectContaining({ halfCheckedKeys: [] }),
  );
  await user.keyboard('{ArrowRight}');
  expect(row('C')).toHaveAttribute('aria-checked', 'false');
  await user.click(screen.getByText('A'));
  expect(row('Orders')).toHaveAttribute('aria-checked', 'mixed');
  expect(onCheck).toHaveBeenLastCalledWith(
    [2],
    expect.objectContaining({ halfCheckedKeys: [0] }),
  );
  await user.click(screen.getByText('C'));
  expect(onCheck).toHaveBeenCalledTimes(2);
});

it('honors controlled strict mode and recovers focus when an ancestor collapses', async () => {
  const user = userEvent.setup(),
    onCheck = vi.fn();
  const { rerender } = render(
    <Tree
      {...props}
      checkable
      checkStrictly
      checkedKeys={[]}
      expandedKeys={[0]}
      onCheck={onCheck}
    />,
  );
  await user.tab();
  await user.keyboard(' {ArrowRight}');
  expect(onCheck).toHaveBeenCalledWith([0], expect.any(Object));
  expect(row('Orders')).toHaveAttribute('aria-checked', 'false');
  active('A');
  rerender(<Tree {...props} checkable expandedKeys={[]} />);
  active('Orders');
});

it('rejects duplicate keys even in collapsed subtrees', () => {
  expect(() =>
    renderToStaticMarkup(
      <Tree {...props} treeData={[...props.treeData, { key: 2, title: 'duplicate' }]} />,
    ),
  ).toThrow('Duplicate tree key');
});
