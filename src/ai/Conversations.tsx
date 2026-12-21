import { forwardRef, useId, useState, type ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

export interface ConversationItem {
  key: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}
export interface ConversationsProps {
  items: readonly ConversationItem[];
  activeKey?: string;
  defaultActiveKey?: string;
  onActiveChange?: (key: string, item: ConversationItem) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export const Conversations = forwardRef<HTMLUListElement, ConversationsProps>(
  function Conversations(
    { items, activeKey, defaultActiveKey, onActiveChange, label, className, disabled },
    ref,
  ) {
    const config = useConfig();
    const [local, setLocal] = useState(defaultActiveKey);
    const active = activeKey ?? local;
    return (
      <ul
        ref={ref}
        className={cx('ai-conversations', className)}
        aria-label={label ?? (config.locale === 'en-US' ? 'Conversations' : '历史会话')}
      >
        {items.map((item) => (
          <li key={item.key}>
            <button
              type="button"
              aria-current={item.key === active ? 'true' : undefined}
              disabled={item.disabled || (disabled ?? config.disabled)}
              onClick={() => {
                if (active === item.key) return;
                if (activeKey === undefined) setLocal(item.key);
                onActiveChange?.(item.key, item);
              }}
            >
              {item.icon != null && <span aria-hidden="true">{item.icon} </span>}
              <bdi>{item.label}</bdi>
            </button>
          </li>
        ))}
      </ul>
    );
  },
);

export interface SourceItem {
  key: string;
  title: string;
  url?: string;
  description?: string;
}
export interface SourcesProps {
  items: readonly SourceItem[];
  title?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpand?: (open: boolean) => void;
  /** Exact lower-case URL hosts, including any non-default port. An empty array blocks all links. */
  allowedHosts?: readonly string[];
  disabled?: boolean;
  className?: string;
}

function linkFor(input?: string, hosts?: readonly string[]) {
  if (!input) return;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.username || url.password) return;
    if (hosts && !hosts.includes(url.host)) return;
    return url;
  } catch {
    return;
  }
}

export const Sources = forwardRef<HTMLDivElement, SourcesProps>(function Sources(
  { items, title, expanded, defaultExpanded = true, onExpand, allowedHosts, className, disabled },
  ref,
) {
  const config = useConfig();
  const locked = disabled ?? config.disabled;
  const [local, setLocal] = useState(defaultExpanded);
  const open = expanded ?? local;
  const id = useId();
  if (!items.length) return null;
  return (
    <div ref={ref} className={cx('ai-sources', className)}>
      <button
        type="button"
        disabled={locked}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => {
          if (expanded === undefined) setLocal(!open);
          onExpand?.(!open);
        }}
      >
        <span aria-hidden="true">{open ? '−' : '+'} </span>
        {title ?? (config.locale === 'en-US' ? 'Sources' : '引用来源')} ({items.length})
      </button>
      <ol id={id} hidden={!open}>
        {items.map((item) => {
          const url = locked ? undefined : linkFor(item.url, allowedHosts);
          return (
            <li key={item.key}>
              {url ? (
                <a href={url.href} target="_blank" rel="noopener noreferrer">
                  <bdi>{item.title}</bdi> <small dir="ltr">({url.host})</small>
                </a>
              ) : (
                <bdi>{item.title}</bdi>
              )}
              {item.description && <div>{item.description}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
});
