import React, { useState, useEffect } from 'react';
export interface ErrorBoundaryProps {
  children?: React.ReactNode;
  fallback: (error: unknown, reset: () => void) => React.ReactNode;
  onError?: (error: unknown, info: React.ErrorInfo) => void;
  resetKey?: React.Key;
}
type BoundaryState = { failed: false } | { failed: true; error: unknown };
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { failed: true, error };
  }
  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    this.props.onError?.(error, info);
  }
  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.failed && !Object.is(prev.resetKey, this.props.resetKey)) this.reset();
  }
  private reset = () => this.setState({ failed: false });
  render() {
    return this.state.failed
      ? this.props.fallback(this.state.error, this.reset)
      : this.props.children;
  }
}
export function Transition({
  open,
  duration = 180,
  children,
  afterLeave,
}: React.PropsWithChildren<{ open: boolean; duration?: number; afterLeave?: () => void }>) {
  const [mounted, set] = useState(open);
  const ms = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  const callback = React.useRef(afterLeave);
  useEffect(() => {
    callback.current = afterLeave;
  }, [afterLeave]);
  useEffect(() => {
    if (open) {
      set(true);
      return;
    }
    if (!mounted) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(
      () => {
        set(false);
        callback.current?.();
      },
      reduce ? 0 : ms,
    );
    return () => clearTimeout(t);
  }, [open, mounted, ms]);
  if (!mounted && !open) return null;
  return (
    <div
      className="ai-transition"
      data-state={open ? 'in' : 'out'}
      {...(!open ? { inert: '' } : {})}
      style={{ animationDuration: ms + 'ms' }}
    >
      {children}
    </div>
  );
}
