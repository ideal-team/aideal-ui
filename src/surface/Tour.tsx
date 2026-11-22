import * as React from 'react';
import { Button } from '../button';
import { useControllableState } from '../controls/useControllableState';
import { useConfig } from '../theme';
import { floatingPosition, type Placement } from './popup';
import { useModalDialog } from './useModalDialog';

type TourPlacement = Placement | 'center';
type Scroll = boolean | ScrollIntoViewOptions;
export interface TourStep {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Read after mount. Missing, detached and hidden targets fall back to the center. */
  target?: HTMLElement | null | (() => HTMLElement | null | undefined);
  placement?: TourPlacement;
  scrollIntoViewOptions?: Scroll;
  mask?: boolean;
  onClose?: () => void;
}
export interface TourProps {
  steps: readonly TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Zero-based step index. Out-of-range values are clamped to the available steps. */
  current?: number;
  defaultCurrent?: number;
  onChange?: (next: number) => void;
  onClose?: (current: number) => void;
  onFinish?: () => void;
  placement?: TourPlacement;
  gap?: { offset?: number; radius?: number };
  scrollIntoViewOptions?: Scroll;
  /** Visual mask only. The tour is always modal, including the highlighted area. */
  mask?: boolean;
  keyboard?: boolean;
  /** Reduced-motion preference always wins. */
  animated?: boolean;
}

function useTourPosition(
  card: React.RefObject<HTMLDivElement | null>,
  ring: React.RefObject<HTMLDivElement | null>,
  step: TourStep | undefined,
  index: number,
  placement: TourPlacement,
  scroll: Scroll,
  offset: number,
  animated: boolean,
) {
  const last = React.useRef<{ element: HTMLElement; index: number } | undefined>(undefined);
  React.useEffect(() => {
    const panel = card.current,
      hole = ring.current;
    if (!step || !panel || !hole) {
      last.current = undefined;
      return;
    }
    let target: HTMLElement | null = null;
    let resize: ResizeObserver | undefined;
    let disposed = false;
    const place = () => {
      if (disposed) return;
      const width = document.documentElement.clientWidth || window.innerWidth;
      const height = document.documentElement.clientHeight || window.innerHeight;
      const item = typeof step.target === 'function' ? step.target() : step.target;
      const next = item?.isConnected ? item : null;
      if (target !== next) {
        if (target) resize?.unobserve(target);
        target = next;
        attributes.disconnect();
        if (target) {
          resize?.observe(target);
          // Masonry can move an ancestor without resizing the target itself.
          for (let node: HTMLElement | null = target; node; node = node.parentElement) {
            attributes.observe(node, { attributeFilter: ['hidden', 'class', 'style'] });
          }
        }
      }
      let rect =
        target && !target.hidden && getComputedStyle(target).visibility === 'visible'
          ? target.getBoundingClientRect()
          : undefined;
      if (
        target &&
        rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        (last.current?.element !== target || last.current.index !== index)
      ) {
        last.current = { element: target, index };
        if (
          scroll &&
          (rect.top < 0 || rect.left < 0 || rect.bottom > height || rect.right > width)
        ) {
          const motion =
            animated && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          const options =
            scroll === true ? { block: 'center' as const, inline: 'nearest' as const } : scroll;
          target.scrollIntoView?.({
            ...options,
            behavior: motion ? options.behavior : 'instant',
          });
          rect = target.getBoundingClientRect();
        }
      }
      const size = panel.getBoundingClientRect();
      let position = {
        top: Math.max(8, (height - size.height) / 2),
        left: Math.max(8, (width - size.width) / 2),
      };
      const valid =
        rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.right > 0 &&
        rect.top < height &&
        rect.left < width;
      if (rect && valid) {
        const x = Math.max(0, rect.left - offset);
        const y = Math.max(0, rect.top - offset);
        const anchor = new DOMRect(
          x,
          y,
          Math.min(width, rect.right + offset) - x,
          Math.min(height, rect.bottom + offset) - y,
        );
        Object.assign(hole.style, {
          left: x + 'px',
          top: y + 'px',
          width: anchor.width + 'px',
          height: anchor.height + 'px',
        });
        if (placement !== 'center')
          position = floatingPosition(anchor, size, width, height, placement);
      }
      hole.hidden = !valid;
      panel.style.top = position.top + 'px';
      panel.style.left = position.left + 'px';
    };
    const attributes = new MutationObserver(place);
    if (typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(place);
      resize.observe(panel);
    }
    place();
    // A delayed mount or a removed target can change the layout without a scroll.
    const mutations = new MutationObserver(place);
    mutations.observe(document.body, { subtree: true, childList: true });
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      disposed = true;
      attributes.disconnect();
      mutations.disconnect();
      resize?.disconnect();
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  }, [card, ring, step, index, placement, scroll, offset, animated]);
}

export function Tour({
  steps,
  open,
  defaultOpen = false,
  current,
  defaultCurrent = 0,
  onOpenChange,
  onChange,
  onClose,
  onFinish,
  placement = 'bottom',
  mask = true,
  keyboard = true,
  scrollIntoViewOptions = true,
  gap,
  animated = true,
}: TourProps) {
  const config = useConfig();
  const zh = config.locale === 'zh-CN';
  const [shown, show] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: (value) => onOpenChange?.(value),
  });
  const [cursor, go, reset] = useControllableState({
    value: current,
    defaultValue: defaultCurrent,
    onChange: (value) => onChange?.(value),
  });
  const index = Number.isSafeInteger(cursor)
    ? Math.max(0, Math.min(cursor, steps.length - 1))
    : 0;
  const step = shown ? steps[index] : undefined;
  const last = index === steps.length - 1;
  const dialog = useModalDialog(!!step, true);
  const card = React.useRef<HTMLDivElement>(null);
  const ring = React.useRef<HTMLDivElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const title = React.useId(),
    text = React.useId(),
    progress = React.useId();
  const active = !!step;
  useTourPosition(
    card,
    ring,
    step,
    index,
    step?.placement ?? placement,
    step?.scrollIntoViewOptions ?? scrollIntoViewOptions,
    Math.max(0, gap?.offset ?? 6),
    animated,
  );
  React.useEffect(() => {
    if (active) {
      if (card.current) card.current.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    }
  }, [index, active]);
  React.useEffect(() => {
    if (!shown) reset();
  }, [shown, reset]);
  if (!step) return null;
  function close() {
    step?.onClose?.();
    onClose?.(index);
    show(false);
  }
  function next() {
    if (!last) go(index + 1);
    else {
      onFinish?.();
      show(false);
    }
  }
  function navigate(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (
      !keyboard ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    )
      return;
    const origin = event.target as HTMLElement;
    if (
      origin.closest('dialog') !== dialog.current ||
      origin.closest('input,select,textarea,[contenteditable],[role="slider"]')
    )
      return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const forward = (event.key === 'ArrowRight') !== (config.direction === 'rtl');
    const dest = index + (forward ? 1 : -1);
    if (dest >= 0 && dest < steps.length) go(dest);
  }
  return (
    <dialog
      ref={dialog}
      className="ai-dialog ai-tour"
      data-mask={step.mask ?? mask}
      data-animated={animated}
      aria-labelledby={title}
      aria-describedby={step.description != null ? progress + ' ' + text : progress}
      onKeyDown={navigate}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (keyboard) close();
      }}
    >
      <div
        ref={ring}
        className="ai-tour-ring"
        aria-hidden="true"
        style={{ borderRadius: gap?.radius ?? 2 }}
      />
      <div ref={card} className="ai-tour-card">
        <header>
          <h2 id={title} ref={heading} tabIndex={-1}>
            {step.title}
          </h2>
          <Button
            type="text"
            disabled={false}
            aria-label={zh ? '关闭引导' : 'Close tour'}
            onClick={close}
          >
            ×
          </Button>
        </header>
        {step.description != null && (
          <div id={text} className="ai-tour-text">
            {step.description}
          </div>
        )}
        <footer>
          <span id={progress} role="status">
            {zh
              ? '第 ' + (index + 1) + ' 步，共 ' + steps.length + ' 步'
              : 'Step ' + (index + 1) + ' of ' + steps.length}
          </span>
          {index > 0 && (
            <Button disabled={false} onClick={() => go(index - 1)}>
              {zh ? '上一步' : 'Previous'}
            </Button>
          )}
          <Button type="primary" disabled={false} onClick={next}>
            {last ? (zh ? '完成' : 'Finish') : zh ? '下一步' : 'Next'}
          </Button>
        </footer>
      </div>
    </dialog>
  );
}
