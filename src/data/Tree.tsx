import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';

export type TreeKey = string | number;
export interface TreeNode {
  key: TreeKey;
  title: string;
  disabled?: boolean;
  children?: readonly TreeNode[];
}
export interface TreeProps {
  treeData: readonly TreeNode[];
  'aria-label': string;
  expandedKeys?: readonly TreeKey[];
  defaultExpandedKeys?: readonly TreeKey[];
  defaultExpandAll?: boolean;
  onExpand?: (keys: TreeKey[], node: TreeNode) => void;
  selectedKeys?: readonly TreeKey[];
  defaultSelectedKeys?: readonly TreeKey[];
  onSelect?: (keys: TreeKey[], node: TreeNode) => void;
  checkable?: boolean;
  checkStrictly?: boolean;
  checkedKeys?: readonly TreeKey[];
  defaultCheckedKeys?: readonly TreeKey[];
  onCheck?: (keys: TreeKey[], info: { node: TreeNode; halfCheckedKeys: TreeKey[] }) => void;
  className?: string;
  disabled?: boolean;
}
interface Entry {
  node: TreeNode;
  parent?: Entry;
  disabled: boolean;
  index: number;
}

function indexTree(data: readonly TreeNode[]) {
  const entries = new Map<TreeKey, Entry>();
  function visit(nodes: readonly TreeNode[], parent?: Entry) {
    for (const node of nodes) {
      if (entries.has(node.key)) throw new Error(`Duplicate tree key: ${node.key}`);
      const entry: Entry = {
        node,
        parent,
        disabled: !!node.disabled || !!parent?.disabled,
        index: entries.size,
      };
      entries.set(node.key, entry);
      if (node.children) visit(node.children, entry);
    }
  }
  visit(data);
  return entries;
}

function conduct(entries: Map<TreeKey, Entry>, source: Iterable<TreeKey>, strict: boolean) {
  const checked = new Set(source),
    mixed = new Set<TreeKey>();
  if (!strict) {
    for (const { node, parent, disabled } of entries.values())
      if (!disabled && parent && checked.has(parent.node.key)) checked.add(node.key);
    // Preorder reversed visits every child before its parent.
    for (const { node, disabled } of [...entries.values()].reverse()) {
      if (disabled || !node.children) continue;
      const children = node.children.filter((c) => !c.disabled);
      if (!children.length) continue;
      if (children.every((child) => checked.has(child.key))) checked.add(node.key);
      else if (children.some((child) => checked.has(child.key) || mixed.has(child.key)))
        mixed.add(node.key);
    }
  }
  return { checked, mixed };
}

export function Tree({
  treeData,
  'aria-label': label,
  className,
  disabled: disabledProp,
  expandedKeys,
  defaultExpandedKeys,
  defaultExpandAll,
  onExpand,
  selectedKeys,
  defaultSelectedKeys = [],
  onSelect,
  checkable = false,
  checkStrictly = false,
  checkedKeys,
  defaultCheckedKeys = [],
  onCheck,
}: TreeProps) {
  const config = useConfig();
  const disabled = disabledProp ?? config.disabled;
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const entries = useMemo(() => indexTree(treeData), [treeData]);
  const [localExpanded, setExpanded] = useState<readonly TreeKey[]>(() =>
    defaultExpandAll
      ? [...entries.values()].filter((e) => e.node.children?.length).map((e) => e.node.key)
      : (defaultExpandedKeys ?? []),
  );
  const [localSelected, setSelected] = useState<readonly TreeKey[]>(defaultSelectedKeys);
  const [localChecked, setChecked] = useState<readonly TreeKey[]>(defaultCheckedKeys);
  const expanded = new Set(expandedKeys ?? localExpanded);
  const selected = (selectedKeys ?? localSelected)[0];
  const { checked, mixed } = conduct(entries, checkedKeys ?? localChecked, checkStrictly);
  const visible: Entry[] = [];
  const shown = new Set<TreeKey>();
  for (const e of entries.values()) {
    if (e.parent && (!shown.has(e.parent.node.key) || !expanded.has(e.parent.node.key))) continue;
    visible.push(e);
    shown.add(e.node.key);
  }
  const [cursor, setCursor] = useState<TreeKey>();
  let active =
    cursor !== undefined
      ? entries.get(cursor)
      : visible.find(({ node }) => (checkable ? checked.has(node.key) : node.key === selected));
  while (active && !shown.has(active.node.key)) active = active.parent;
  active = active ?? visible[0];
  const activeId = active ? prefix + '-' + active.index : undefined;
  useEffect(() => {
    const el = root.current;
    if (el && activeId && el.ownerDocument.activeElement === el)
      el.ownerDocument
        .getElementById(activeId)
        ?.firstElementChild?.scrollIntoView?.({ block: 'nearest' });
  }, [activeId]);

  function expand(entry: Entry) {
    if (disabled || entry.disabled || !entry.node.children?.length) return;
    const key = entry.node.key;
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    if (expandedKeys === undefined) setExpanded([...next]);
    onExpand?.([...next], entry.node);
  }

  function activate(entry: Entry) {
    if (disabled || entry.disabled) return;
    const { node } = entry;
    if (!checkable) {
      const next = selected === node.key ? [] : [node.key];
      if (selectedKeys === undefined) setSelected([...next]);
      onSelect?.(next, node);
      return;
    }
    const next = new Set(checked);
    if (!next.has(node.key)) next.add(node.key);
    else {
      next.delete(node.key);
      if (!checkStrictly) {
        for (let p = entry.parent; p; p = p.parent) next.delete(p.node.key);
        function clearChildren(row: TreeNode) {
          for (const child of row.children ?? []) {
            if (child.disabled) continue;
            next.delete(child.key);
            clearChildren(child);
          }
        }
        clearChildren(node);
      }
    }
    const result = conduct(entries, next, checkStrictly);
    if (checkedKeys === undefined) setChecked([...result.checked]);
    onCheck?.([...result.checked], { node, halfCheckedKeys: [...result.mixed] });
  }

  function keydown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      !active ||
      disabled ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    )
      return;
    const index = visible.indexOf(active);
    let next: Entry | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = visible[index + 1];
        break;
      case 'ArrowUp':
        next = visible[index - 1];
        break;
      case 'Home':
        next = visible[0];
        break;
      case 'End':
        next = visible[visible.length - 1];
        break;
      case 'ArrowRight':
        if (active.node.children?.length) {
          if (expanded.has(active.node.key)) next = visible[index + 1];
          else expand(active);
        }
        break;
      case 'ArrowLeft':
        if (expanded.has(active.node.key) && active.node.children?.length) expand(active);
        else next = active.parent;
        break;
      case ' ':
      case 'Enter':
        activate(active);
        break;
      default:
        if (event.key.length !== 1) return;
        next = visible
          .slice(index + 1)
          .concat(visible.slice(0, index + 1))
          .find((e) =>
            e.node.title.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
          );
    }
    event.preventDefault();
    setCursor((next ?? active).node.key);
  }

  function renderNodes(nodes: readonly TreeNode[]): ReactNode {
    return nodes.map((node) => {
      const entry = entries.get(node.key)!;
      const open = node.children?.length ? expanded.has(node.key) : undefined;
      const state = mixed.has(node.key) ? 'mixed' : checked.has(node.key);
      return (
        <div
          role="treeitem"
          id={prefix + '-' + entry.index}
          key={entry.index}
          data-active={entry === active || undefined}
          aria-label={node.title}
          aria-expanded={open}
          aria-disabled={disabled || entry.disabled || undefined}
          aria-selected={checkable ? undefined : node.key === selected}
          aria-checked={checkable ? state : undefined}
        >
          <div
            className="ai-tree-line"
            onClick={(event) => {
              if (disabled) return;
              root.current?.focus({ preventScroll: true });
              setCursor(node.key);
              if ((event.target as Element).closest('[data-toggle]')) expand(entry);
              else activate(entry);
            }}
          >
            <span data-toggle={open !== undefined ? '' : undefined} aria-hidden="true">
              {open === undefined ? '' : open ? '−' : '+'}
            </span>
            {checkable && (
              <span aria-hidden="true">{state === 'mixed' ? '◩' : state ? '☑' : '☐'}</span>
            )}
            {node.title}
          </div>
          {open && <div role="group">{renderNodes(node.children!)}</div>}
        </div>
      );
    });
  }
  return (
    <div
      ref={root}
      role="tree"
      aria-label={label}
      aria-disabled={disabled || undefined}
      aria-multiselectable={checkable || undefined}
      aria-activedescendant={activeId}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={keydown}
      className={cx('ai-tree', className)}
    >
      {renderNodes(treeData)}
    </div>
  );
}
