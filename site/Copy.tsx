import React, { useEffect, useRef, useState } from 'react';
import { Modal } from 'aideal-ui';

type CopyProps = { text: string; label: string; className?: string };

export function Copy({ text, label, className }: CopyProps) {
  const [done, setDone] = useState(false);
  const [manual, setManual] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    setDone(false);
    return () => window.clearTimeout(timer.current);
  }, [text]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1600);
    } catch {
      setManual(true);
    }
  }

  return (
    <>
      <button className={className} type="button" onClick={copy}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {done ? (
            <path d="m4 12 5 5L20 6" />
          ) : (
            <>
              <rect x="8" y="8" width="12" height="13" rx="2" />
              <path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1" />
            </>
          )}
        </svg>
        <span aria-live="polite">{done ? '已复制' : label}</span>
      </button>
      {manual && (
        <Modal open title="手动复制" footer={null} onCancel={() => setManual(false)}>
          <p>浏览器无法访问剪贴板。请选中下方内容，按 ⌘C 或 Ctrl+C 复制。</p>
          <textarea
            readOnly
            aria-label="待复制内容"
            className="lib-input"
            rows={9}
            value={text}
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </Modal>
      )}
    </>
  );
}

export function Code({ text, title }: { text: string; title?: string }) {
  return (
    <div className="lib-code">
      {title && <span>{title}</span>}
      <Copy text={text} label="复制代码" />
      <pre tabIndex={0} role="region" aria-label={title || '示例代码'}>
        {text}
      </pre>
    </div>
  );
}
