import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VirtualTree } from '../src';
const data = [
  {
    key: 'root',
    title: '目录',
    children: Array.from({ length: 2000 }, (_, key) => ({
      key,
      title: '组件' + key,
    })),
  },
];
test('jump to the end, select a leaf, and collapse from the outside', async () => {
  const u = userEvent.setup(),
    select = vi.fn();
  const demo = (expand: boolean) => (
    <VirtualTree
      treeData={data}
      aria-label="文档"
      expandedKeys={expand ? ['root'] : []}
      onSelect={select}
      height={100}
      itemHeight={25}
      overscan={0}
    />
  );
  const v = render(demo(true));
  const tree = screen.getByRole('tree');
  await u.tab();
  await u.keyboard('{End}{Enter}');
  const leaf = screen.getByRole('treeitem', { name: '组件1999' });
  expect(leaf).toHaveAttribute('aria-level', '2');
  expect(leaf).toHaveAttribute('aria-posinset', '2000');
  expect(leaf).toHaveAttribute('aria-setsize', '2000');
  expect(leaf).toHaveAttribute('aria-selected', 'true');
  expect(select).toHaveBeenCalledWith([1999], data[0].children[1999]);
  expect(tree.scrollTop).toBe(49925);
  v.rerender(demo(false));
  expect(tree).toHaveAttribute('aria-activedescendant', screen.getByText('目录').id);
  expect(tree.scrollTop).toBe(0);
});
test('scroll keeps active descendant mounted without expanding the whole tree', () => {
  render(
    <VirtualTree
      treeData={data}
      defaultExpandAll
      aria-label="目录"
      height={80}
      itemHeight={20}
      overscan={0}
    />,
  );
  const tree = screen.getByRole('tree');
  fireEvent.scroll(tree, { target: { scrollTop: 1000 } });
  expect(screen.getAllByRole('treeitem')).toHaveLength(5);
  expect(document.getElementById(tree.getAttribute('aria-activedescendant')!)).toHaveTextContent(
    '目录',
  );
});
test('handles key zero and a disabled ancestor', async () => {
  const u = userEvent.setup(),
    select = vi.fn();
  render(
    <VirtualTree
      aria-label="停用"
      treeData={[{ ...data[0], disabled: true }]}
      defaultExpandAll
      height={100}
      onSelect={select}
    />,
  );
  await u.tab();
  await u.keyboard('{ArrowRight}{Enter}');
  expect(screen.getByRole('tree')).toHaveAttribute(
    'aria-activedescendant',
    screen.getByText('组件0').id,
  );
  expect(select).not.toHaveBeenCalled();
});
