import { forwardRef, useId, useState, type ReactNode } from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';

const labels = {
  'zh-CN': {
    pending: '等待中',
    running: '进行中',
    success: '已完成',
    error: '失败',
    cancelled: '已停止',
  },
  'en-US': {
    pending: 'Pending',
    running: 'Running',
    success: 'Completed',
    error: 'Failed',
    cancelled: 'Cancelled',
  },
};
export interface ThoughtChainItem {
  key: string;
  title: string;
  status: keyof (typeof labels)['zh-CN'];
  content?: ReactNode;
}
export interface ThoughtChainProps {
  items: readonly ThoughtChainItem[];
  defaultExpandedKeys?: readonly string[];
  expandedKeys?: readonly string[];
  onExpand?: (keys: string[]) => void;
  disabled?: boolean;
  className?: string;
  label?: string;
}

function StepRow({
  item,
  open,
  toggle,
  disabled,
}: {
  item: ThoughtChainItem;
  open: boolean;
  toggle: () => void;
  disabled: boolean;
}) {
  const id = useId();
  const config = useConfig();
  const expandable = item.content != null;
  return (
    <li data-status={item.status} aria-current={item.status === 'running' ? 'step' : undefined}>
      {expandable ? (
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
        >
          <span aria-hidden="true">{open ? '−' : '+'} </span>
          {item.title}
        </button>
      ) : (
        <span>{item.title}</span>
      )}
      <small>{labels[config.locale][item.status]}</small>
      {expandable && (
        <div id={id} hidden={!open}>
          {item.content}
        </div>
      )}
    </li>
  );
}

/** Show public task events such as a completed lookup or a cancelled export. */
export const ThoughtChain = forwardRef<HTMLOListElement, ThoughtChainProps>(function ThoughtChain(
  { items, defaultExpandedKeys = [], expandedKeys, onExpand, disabled, className, label },
  ref,
) {
  const config = useConfig();
  const [local, setLocal] = useState(defaultExpandedKeys);
  const expanded = new Set(expandedKeys ?? local);
  function toggle(key: string) {
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    const values = [...next];
    if (expandedKeys === undefined) setLocal(values);
    onExpand?.(values);
  }
  return (
    <ol
      ref={ref}
      className={cx('ai-thought-chain', className)}
      aria-label={label ?? (config.locale === 'en-US' ? 'Task progress' : '任务进度')}
    >
      {items.map((item) => (
        <StepRow
          key={item.key}
          item={item}
          open={expanded.has(item.key)}
          disabled={disabled ?? config.disabled}
          toggle={() => toggle(item.key)}
        />
      ))}
    </ol>
  );
});
