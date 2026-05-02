import { useId, useRef, type ReactNode } from 'react';
import { useConfig } from '../theme';
import { cx } from '../cx';
import { useControllableState } from '../controls/useControllableState';
import { navigationHref } from './navigationHref';

type Keys = readonly string[];
function useExpanded(
  value: Keys | undefined,
  initial: Keys,
  onChange?: (keys: string[]) => void,
  accordion = false,
) {
  const [keys, request] = useControllableState<Keys>({
    value,
    defaultValue: initial,
    onChange: (next) => onChange?.([...next]),
  });
  const active = accordion ? keys.slice(0, 1) : keys;
  return {
    active: new Set(active),
    toggle(key: string) {
      if (active.includes(key)) request(active.filter((k) => k !== key));
      else request(accordion ? [key] : [...active, key]);
    },
  };
}

export interface MenuItem {
  key: string;
  label: ReactNode;
  href?: string;
  disabled?: boolean;
  children?: readonly MenuItem[];
}
export interface MenuProps {
  items: readonly MenuItem[];
  selectedKeys?: Keys;
  defaultSelectedKeys?: Keys;
  onSelect?: (info: { key: string; selectedKeys: string[] }) => void;
  openKeys?: Keys;
  defaultOpenKeys?: Keys;
  onOpenChange?: (keys: string[]) => void;
  disabled?: boolean;
  className?: string;
  label?: string;
}
interface MenuState {
  blocked: boolean;
  current?: string;
  select: (key: string) => void;
  expanded: ReturnType<typeof useExpanded>;
}

function NavItem({ item, state }: { item: MenuItem; state: MenuState }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const inactive = state.blocked || !!item.disabled;
  const active = state.current === item.key;
  const open = state.expanded.active.has(item.key);
  if (item.children?.length) {
    const next = inactive ? { ...state, blocked: true } : state;
    return (
      <li
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open || inactive || event.defaultPrevented) return;
          event.preventDefault();
          trigger.current?.focus();
          state.expanded.toggle(item.key);
        }}
      >
        <button
          type="button"
          disabled={inactive}
          ref={trigger}
          aria-controls={id}
          aria-expanded={open}
          onClick={() => state.expanded.toggle(item.key)}
        >
          {item.label}
        </button>
        <ul id={id} hidden={!open}>
          {item.children.map((child) => (
            <NavItem item={child} state={next} key={child.key} />
          ))}
        </ul>
      </li>
    );
  }
  const href = navigationHref(item.href);
  const select = () => state.select(item.key);
  return (
    <li>
      {item.href !== undefined ? (
        !inactive && href ? (
          <a
            href={href}
            aria-current={active ? 'page' : undefined}
            onClick={(e) => {
              if (!e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey) select();
            }}
          >
            {item.label}
          </a>
        ) : (
          <span aria-disabled="true">{item.label}</span>
        )
      ) : (
        <button
          type="button"
          aria-current={active ? 'page' : undefined}
          disabled={inactive}
          onClick={select}
        >
          {item.label}
        </button>
      )}
    </li>
  );
}
export function Menu({
  items,
  selectedKeys,
  defaultSelectedKeys = [],
  onSelect,
  openKeys,
  defaultOpenKeys = [],
  onOpenChange,
  disabled,
  className,
  label,
}: MenuProps) {
  const config = useConfig();
  const [selected, set] = useControllableState<Keys>({
    value: selectedKeys,
    defaultValue: defaultSelectedKeys,
  });
  const state: MenuState = {
    current: selected[0],
    blocked: disabled ?? config.disabled,
    select: (key) => {
      set([key]);
      onSelect?.({ key, selectedKeys: [key] });
    },
    expanded: useExpanded(openKeys, defaultOpenKeys, onOpenChange),
  };
  return (
    <nav
      className={cx('ai-menu', className)}
      aria-label={label ?? (config.locale === 'zh-CN' ? '主导航' : 'Main navigation')}
    >
      <ul>
        {items.map((item) => (
          <NavItem key={item.key} item={item} state={state} />
        ))}
      </ul>
    </nav>
  );
}

export interface CollapseItem {
  key: string;
  label: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}
export interface CollapseProps {
  items: readonly CollapseItem[];
  activeKey?: string | Keys;
  defaultActiveKey?: string | Keys;
  onChange?: (keys: string[]) => void;
  accordion?: boolean;
  destroyOnHidden?: boolean;
  disabled?: boolean;
  className?: string;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

function asKeys(value?: string | Keys) {
  return typeof value === 'string' ? [value] : value;
}
export function Collapse({
  items,
  activeKey,
  defaultActiveKey,
  onChange,
  accordion,
  destroyOnHidden,
  disabled,
  className,
  headingLevel = 3,
}: CollapseProps) {
  const config = useConfig();
  const id = useId();
  const { active, toggle } = useExpanded(
    asKeys(activeKey),
    asKeys(defaultActiveKey) ?? [],
    onChange,
    accordion,
  );
  const Heading = `h${headingLevel}` as const;
  return (
    <div className={cx('ai-collapse', className)}>
      {items.map((item, i) => {
        const visible = active.has(item.key);
        const panel = id + '-' + i;
        return (
          <div key={item.key}>
            <Heading>
              <button
                type="button"
                aria-expanded={visible}
                aria-controls={panel}
                disabled={item.disabled || (disabled ?? config.disabled)}
                onClick={() => toggle(item.key)}
              >
                {item.label}
              </button>
            </Heading>
            <div hidden={!visible} id={panel} className="ai-collapse-panel">
              {visible || !destroyOnHidden ? item.children : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
