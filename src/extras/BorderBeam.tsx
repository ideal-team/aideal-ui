import * as React from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../cx';
import { useClientLayoutEffect } from '../controls/field';

export type BorderBeamGradient = readonly { color: string; percent: number }[];
export type BorderBeamColor = string | BorderBeamGradient;

export interface BorderBeamItem {
  /** CSS color or gradient stops from 0 to 100, leaving space for a transparent tail. */
  color?: BorderBeamColor;
  /** Beam thickness. Numbers are pixels. Defaults to 1. */
  lineWidth?: number | string;
  /** Distance outside the padding box. Defaults to the host's border widths. */
  outset?: number | string;
  /** Size of the moving square, in pixels or CSS units. Defaults to 100. */
  size?: number | string;
}

export interface BorderBeamProps extends BorderBeamItem {
  /** Single HTML container or component forwarding its ref and className to a container. */
  children: React.ReactElement;
  /** Evenly spaced segments. Defaults to one. */
  count?: number;
  /** One full loop in seconds. Defaults to six. */
  duration?: number;
  /** Overrides count. Omitted fields inherit the common beam settings. */
  items?: readonly BorderBeamItem[];
  /** Freeze the animation without replacing the child or its state. */
  paused?: boolean;
  /** Class applied to each decorative layer. */
  className?: string;
  /** Styles applied to each decorative layer. */
  style?: React.CSSProperties;
}

function gradient(color: BorderBeamColor | undefined) {
  const stops = typeof color === 'string' ? [{ color, percent: 0 }] : (color ?? []);
  const ordered = stops
    .filter((stop) => Number.isFinite(stop.percent) && stop.color.trim())
    .sort((a, b) => a.percent - b.percent);
  if (!ordered.length) return undefined;
  const parts = ordered.map((stop) => {
    const percent = Math.max(0, Math.min(100, stop.percent));
    return stop.color + ' ' + Math.round(percent * 70) / 100 + '%';
  });
  const last = ordered[ordered.length - 1];
  if (last.percent < 100) parts.push(last.color + ' 70%');
  return 'linear-gradient(to left, ' + parts.join(', ') + ', transparent 100%)';
}

function length(value: number | string | undefined, fallback: string) {
  if (typeof value === 'string') return value.trim() || fallback;
  return value !== undefined && Number.isFinite(value) && value >= 0 ? value + 'px' : fallback;
}

function outside(value: number | string | undefined, measured: string) {
  if (typeof value === 'number' && Number.isFinite(value)) return -value + 'px';
  return typeof value === 'string' && value.trim() ? 'calc(-1 * (' + value + '))' : measured;
}

// Only decorate HTML containers and components known to forward a DOM ref.
function canHost(type: unknown): boolean {
  if (typeof type === 'string')
    return !/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr|textarea|select|svg)$/.test(
      type,
    );
  const component = type as { $$typeof?: symbol; type?: unknown };
  return (
    component?.$$typeof === Symbol.for('react.forward_ref') ||
    (component?.$$typeof === Symbol.for('react.memo') && canHost(component.type))
  );
}

function useBorderInset(host: HTMLElement | null, auto: boolean) {
  const [inset, setInset] = React.useState('0px');
  useClientLayoutEffect(() => {
    if (!host || !auto) return;
    const measure = () => {
      const css = getComputedStyle(host);
      const widths = [
        css.borderTopWidth,
        css.borderRightWidth,
        css.borderBottomWidth,
        css.borderLeftWidth,
      ];
      setInset(widths.map((width) => -(parseFloat(width) || 0) + 'px').join(' '));
    };
    measure();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(host);
    const mutation = new MutationObserver(measure);
    mutation.observe(host, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => {
      resize?.disconnect();
      mutation.disconnect();
    };
  }, [host, auto]);
  return inset;
}

type HostProps = React.HTMLAttributes<HTMLElement> & React.RefAttributes<HTMLElement>;

export function BorderBeam({
  children,
  duration = 6,
  count = 1,
  items,
  color,
  lineWidth,
  size,
  outset,
  paused,
  className,
  style,
}: BorderBeamProps) {
  const child = React.Children.only(children) as React.ReactElement<HostProps>;
  const previous = child.props.ref;
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const attach = React.useCallback(
    (element: HTMLElement | null) => {
      const cleanup = typeof previous === 'function' ? previous(element) : undefined;
      if (previous && typeof previous === 'object') previous.current = element;
      // Some ref-forwarding components expose an imperative handle, not a DOM element.
      setHost(
        element instanceof HTMLElement &&
          canHost(element.localName) &&
          getComputedStyle(element).position !== 'static'
          ? element
          : null,
      );
      // React calls a returned cleanup instead of calling that ref with null.
      if (typeof cleanup === 'function') {
        return () => {
          setHost(null);
          cleanup();
        };
      }
    },
    [previous],
  );

  const total = items?.length ?? (Number.isFinite(count) && count >= 1 ? Math.floor(count) : 1);
  const period = Number.isFinite(duration) && duration > 0 ? duration : 6;
  const inset = useBorderInset(
    host,
    total > 0 &&
      outset === undefined &&
      (!items || items.some((item) => item.outset === undefined)),
  );
  if (!canHost(child.type) || child.props.dangerouslySetInnerHTML) return child;

  const props: HostProps = {
    className: cx('ai-border-beam-host', child.props.className),
    ref: attach,
  };
  // Avoid React's textContent fast path clearing the portal when direct text changes.
  if (typeof child.type === 'string') props.children = <>{child.props.children}</>;
  return (
    <>
      {React.cloneElement(child, props)}
      {host &&
        total > 0 &&
        createPortal(
          Array.from({ length: total }, (_, index) => {
            const item = items?.[index];
            const vars = {
              ...style,
              '--ai-beam-duration': period + 's',
              '--ai-beam-delay': -(index / total) * period + 's',
              '--ai-beam-size': length(item?.size ?? size, '100px'),
              '--ai-beam-width': length(item?.lineWidth ?? lineWidth, '1px'),
              '--ai-beam-gradient': gradient(item?.color ?? color),
              inset: outside(item?.outset ?? outset, inset),
              pointerEvents: 'none',
            } as React.CSSProperties;
            return (
              <span
                className={cx('ai-border-beam', className)}
                key={index}
                aria-hidden="true"
                data-paused={paused || undefined}
                style={vars}
              />
            );
          }),
          host,
        )}
    </>
  );
}
