import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type HTMLAttributes,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { observeScroll, readScroll, isWindowArea, type ScrollArea } from './scrollFrame';

export interface AffixProps extends HTMLAttributes<HTMLDivElement> {
  offsetTop?: number;
  offsetBottom?: number;
}
export const Affix = forwardRef<HTMLDivElement, AffixProps>(function Affix(
  { offsetTop, offsetBottom, style, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      style={{
        position: 'sticky',
        alignSelf: 'start',
        zIndex: 1,
        ...(offsetBottom != null ? { bottom: offsetBottom } : { top: offsetTop ?? 0 }),
        ...style,
      }}
    />
  );
});

export interface AnchorItem {
  href: `#${string}`;
  title: ReactNode;
}
export interface AnchorProps {
  items: readonly AnchorItem[];
  targetOffset?: number;
  getContainer?: () => ScrollArea | null;
  onChange?: (href: string | null) => void;
  label?: string;
  className?: string;
}

function targetOf(href: string) {
  if (!href.startsWith('#') || href.length === 1) return null;
  try {
    return document.getElementById(decodeURIComponent(href.slice(1)));
  } catch {
    return null;
  }
}

export function Anchor({
  items,
  targetOffset = 0,
  getContainer,
  onChange,
  label,
  className,
}: AnchorProps) {
  const config = useConfig();
  const [active, setActive] = useState<string | null>(null);
  const previous = useRef<string | null>(null);
  useEffect(() => {
    const area = getContainer?.() ?? window;
    return observeScroll(area, () => {
      const { top, height, full, scroll } = readScroll(area);
      let next: string | null = null;
      let max = -Infinity;
      const atBottom = full > height && scroll + height >= full - 1;
      for (const item of items) {
        const target = targetOf(item.href);
        if (
          !target ||
          (!isWindowArea(area) && !area.contains(target)) ||
          target.getClientRects().length === 0
        )
          continue;
        const y = target.getBoundingClientRect().top - top;
        if ((y <= targetOffset + 1 || atBottom) && y >= max) {
          max = y;
          next = item.href;
        }
      }
      if (next !== previous.current) {
        previous.current = next;
        setActive(next);
        onChange?.(next);
      }
    });
  }, [items, getContainer, targetOffset, onChange]);
  return (
    <nav
      aria-label={label ?? (config.locale === 'zh-CN' ? '本页目录' : 'On this page')}
      className={cx('ai-anchor', className)}
    >
      {items.map(({ href, title }) => (
        <a
          key={href}
          href={href.startsWith('#') ? href : undefined}
          aria-current={active === href ? 'location' : undefined}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}
