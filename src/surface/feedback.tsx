import React, { useState, useContext, createContext, useEffect, useMemo, useRef } from 'react';
import { useConfig } from '../theme';
export type StatusType = 'error' | 'info' | 'success' | 'warning';
export interface AlertProps {
  message: React.ReactNode;
  description?: React.ReactNode;
  type?: StatusType;
  onClose?: () => void;
}
export function Alert({ message, description, type = 'info', onClose }: AlertProps) {
  const { locale } = useConfig();
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className="ai-alert" data-type={type}>
      <div>
        <strong>{message}</strong>
        {description != null && <div>{description}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          aria-label={locale === 'zh-CN' ? '关闭' : 'Close'}
          onClick={onClose}
        >
          ×
        </button>
      )}
    </div>
  );
}
export function Result({
  title,
  subTitle,
  status = 'info',
  extra,
}: {
  title: React.ReactNode;
  subTitle?: React.ReactNode;
  status?: StatusType | 404 | 403 | 500;
  extra?: React.ReactNode;
}) {
  return (
    <section className="ai-result" data-type={status}>
      <h2>
        {typeof status === 'number' ? status + ' ' : null}
        {title}
      </h2>
      {subTitle && <div>{subTitle}</div>}
      {extra}
    </section>
  );
}
export function Spin({
  spinning = true,
  tip,
  children,
}: {
  spinning?: boolean;
  tip?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const zh = useConfig().locale === 'zh-CN';
  return (
    <div aria-busy={spinning}>
      {spinning && (
        <div className="ai-spin-label" role="status">
          <span className="ai-spin" aria-hidden />
          {tip ?? (zh ? '加载中' : 'Loading')}
        </div>
      )}
      {children}
    </div>
  );
}
export interface Notice extends Omit<AlertProps, 'onClose'> {
  key?: string;
  duration?: number;
}
type Item = Notice & { id: number };
interface Feedback {
  message: (message: React.ReactNode, options?: Omit<Notice, 'message'>) => void;
  notification: (notice: Notice) => void;
  destroy: (key?: string) => void;
}
const Context = createContext<Feedback | null>(null);
function useApp() {
  const api = useContext(Context);
  if (!api) throw new Error('App.useApp requires an <App> ancestor');
  return api;
}
export function Notification({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const seconds = notice.duration ?? (notice.type === 'error' ? 0 : 4);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (seconds <= 0 || hover || focus) return;
    const timer = setTimeout(() => close.current(), seconds * 1000);
    return () => clearTimeout(timer);
  }, [seconds, hover, focus]);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
    >
      <Alert
        message={notice.message}
        description={notice.description}
        type={notice.type}
        onClose={onClose}
      />
    </div>
  );
}
export function Message({ children, type }: { children: React.ReactNode; type?: StatusType }) {
  return <Alert type={type} message={children} />;
}
function Host({ children, maxCount = 5 }: React.PropsWithChildren<{ maxCount?: number }>) {
  const serial = useRef(0);
  const [queue, set] = useState<Item[]>([]);
  const api = useMemo<Feedback>(() => {
    function notification(n: Notice) {
      const item = { ...n, id: ++serial.current };
      set((list) =>
        list
          .filter((prev) => n.key === undefined || prev.key !== n.key)
          .concat(item)
          .slice(-Math.max(1, Math.floor(maxCount))),
      );
    }
    return {
      notification,
      message: (message, options) => notification({ ...options, message }),
      destroy: (key) =>
        set((list) => (key === undefined ? [] : list.filter((n) => n.key !== key))),
    };
  }, [maxCount]);
  return (
    <Context.Provider value={api}>
      {children}
      <div className="ai-notices">
        {queue.map((n) => (
          <Notification
            key={n.id}
            notice={n}
            onClose={() => set((items) => items.filter((v) => v.id !== n.id))}
          />
        ))}
      </div>
    </Context.Provider>
  );
}
export const App = Object.assign(Host, { useApp });
