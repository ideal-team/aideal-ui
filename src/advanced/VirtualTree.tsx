import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { virtualRange } from '../data/VirtualList';
import type { TreeKey, TreeProps, TreeNode } from '../data/Tree';
export type VirtualTreeProps = Omit<
  TreeProps,
  'checkable' | 'checkStrictly' | 'checkedKeys' | 'defaultCheckedKeys' | 'onCheck'
> & { multiple?: boolean; height: number; itemHeight?: number; overscan?: number };
type Entry = {
  node: TreeNode;
  parent?: Entry;
  depth: number;
  position: number;
  size: number;
  locked: boolean;
  ordinal: number;
};
export function indexNodes(data: readonly TreeNode[]) {
  const rows: Entry[] = [];
  const byKey = new Map<TreeKey, Entry>();
  const append = (nodes: readonly TreeNode[], parent?: Entry) => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      stack.push({
        node,
        parent,
        depth: (parent?.depth ?? 0) + 1,
        position: i + 1,
        size: nodes.length,
        locked: !!(parent?.locked || node.disabled),
        ordinal: -1,
      });
    }
  };
  const stack: Entry[] = [];
  append(data);
  while (stack.length) {
    const item = stack.pop()!,
      key = item.node.key;
    if (byKey.has(key)) throw Error('Duplicate VirtualTree key');
    item.ordinal = rows.length;
    rows.push(item);
    byKey.set(key, item);
    if (item.node.children) append(item.node.children, item);
  }
  return { rows, byKey };
}
export function VirtualTree({
  treeData,
  'aria-label': label,
  expandedKeys,
  defaultExpandedKeys,
  defaultExpandAll,
  onExpand,
  multiple = false,
  selectedKeys,
  defaultSelectedKeys,
  onSelect,
  className,
  disabled,
  height,
  itemHeight = 36,
  overscan = 2,
}: VirtualTreeProps) {
  const id = React.useId(),
    root = React.useRef<HTMLDivElement>(null);
  const config = useConfig(),
    locked = disabled ?? config.disabled;
  const tree = React.useMemo(() => indexNodes(treeData), [treeData]);
  const [localOpen, expand] = React.useState<readonly TreeKey[]>(() =>
    defaultExpandAll
      ? tree.rows.filter((x) => x.node.children?.length).map((x) => x.node.key)
      : (defaultExpandedKeys ?? []),
  );
  const [local, select] = React.useState<readonly TreeKey[]>(defaultSelectedKeys ?? []);
  const [cursor, point] = React.useState<TreeKey>();
  const [scroll, position] = React.useState(0);
  const { expanded, visible, location } = React.useMemo(() => {
    const expanded = new Set(expandedKeys ?? localOpen);
    const visible: Entry[] = [];
    const location = new Map<TreeKey, number>();
    for (const entry of tree.rows) {
      const parent = entry.parent?.node.key;
      if (parent !== undefined && (!expanded.has(parent) || !location.has(parent))) continue;
      location.set(entry.node.key, visible.length);
      visible.push(entry);
    }
    return { expanded, visible, location };
  }, [tree, expandedKeys, localOpen]);
  const selection = selectedKeys ?? local;
  const selected = selection[0];
  const activeKeys = React.useMemo(
    () => new Set(multiple ? selection : selection.slice(0, 1)),
    [selection, multiple],
  );
  let key: TreeKey | undefined = cursor ?? selected;
  while (key !== undefined && !location.has(key)) key = tree.byKey.get(key)?.parent?.node.key;
  const ordinal = key === undefined ? 0 : location.get(key)!;
  const active = visible[ordinal];
  const { start, end, total } = virtualRange(
    visible.length,
    itemHeight,
    height,
    scroll,
    overscan,
  );
  const indices = Array.from({ length: end - start }, (_, i) => start + i);
  if (active && ordinal < start) indices.unshift(ordinal);
  if (active && ordinal >= end) indices.push(ordinal);
  const reveal = React.useCallback(
    (index: number) => {
      const box = root.current;
      if (!box || !visible.length) return;
      const y = index * itemHeight;
      const adjusted = y < box.scrollTop ? y : Math.max(box.scrollTop, y + itemHeight - height);
      if (adjusted !== box.scrollTop) {
        box.scrollTop = adjusted;
        position(adjusted);
      }
    },
    [height, itemHeight, visible.length],
  );
  React.useEffect(() => {
    if (root.current === document.activeElement) reveal(ordinal);
  }, [ordinal, reveal]);
  const toggle = (e: Entry) => {
    if (locked || e.locked || !e.node.children?.length) return;
    const next = new Set(expanded),
      k = e.node.key;
    if (!next.delete(k)) next.add(k);
    if (expandedKeys === undefined) expand([...next]);
    onExpand?.([...next], e.node);
  };
  const activate = (e: Entry) => {
    if (locked || e.locked) return;
    const draft = new Set(activeKeys);
    if (!draft.delete(e.node.key)) {
      if (!multiple) draft.clear();
      draft.add(e.node.key);
    }
    const next = [...draft];
    if (selectedKeys === undefined) select(next);
    onSelect?.(next, e.node);
  };
  function navigate(e: React.KeyboardEvent) {
    if (locked || !active || e.metaKey || e.altKey || e.ctrlKey || e.nativeEvent.isComposing)
      return;
    let i = ordinal;
    const branch = !!active.node.children?.length,
      open = expanded.has(active.node.key);
    switch (e.key) {
      case 'Home':
        i = 0;
        break;
      case 'End':
        i = visible.length - 1;
        break;
      case 'ArrowDown':
        i++;
        break;
      case 'ArrowUp':
        i--;
        break;
      case 'ArrowRight':
        if (branch) {
          if (open) i++;
          else toggle(active);
        }
        break;
      case 'ArrowLeft':
        if (branch && open) toggle(active);
        else if (active.parent) i = location.get(active.parent.node.key)!;
        break;
      case 'Enter':
      case ' ':
        if (!e.repeat) activate(active);
        break;
      default:
        return;
    }
    e.preventDefault();
    if (visible[i]) {
      point(visible[i].node.key);
      reveal(i);
    }
  }
  return (
    <div
      role="tree"
      aria-multiselectable={multiple || undefined}
      aria-label={label}
      className={cx('ai-vtree', className)}
      style={{ height }}
      aria-disabled={locked || undefined}
      ref={root}
      tabIndex={locked ? -1 : 0}
      aria-activedescendant={active ? id + '-' + active.ordinal : undefined}
      onFocus={() => reveal(ordinal)}
      onScroll={(e) => position(e.currentTarget.scrollTop)}
      onKeyDown={navigate}
    >
      <div role="presentation" style={{ position: 'relative', height: total }}>
        {indices.map((i) => {
          const entry = visible[i],
            { node } = entry,
            open = node.children?.length ? expanded.has(node.key) : undefined;
          return (
            <div
              key={typeof node.key + ':' + node.key}
              role="treeitem"
              id={id + '-' + entry.ordinal}
              aria-label={node.title}
              aria-expanded={open}
              aria-disabled={locked || entry.locked || undefined}
              aria-posinset={entry.position}
              aria-setsize={entry.size}
              aria-level={entry.depth}
              aria-selected={activeKeys.has(node.key)}
              data-active={entry === active || undefined}
              style={{
                top: i * itemHeight,
                height: itemHeight,
                paddingInlineStart: Math.min(entry.depth - 1, 20) * 16 + 4,
              }}
              onClick={(event) => {
                if (locked) return;
                root.current?.focus({ preventScroll: true });
                point(node.key);
                reveal(i);
                if ((event.target as Element).closest('[data-toggle]')) toggle(entry);
                else activate(entry);
              }}
            >
              <span aria-hidden data-toggle={open === undefined ? undefined : ''}>
                {open === undefined ? '' : open ? '−' : '+'}
              </span>
              {node.title}
            </div>
          );
        })}
      </div>
    </div>
  );
}
