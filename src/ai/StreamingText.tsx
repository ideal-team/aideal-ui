import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { cx } from '../cx';

export interface StreamingTextProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'dangerouslySetInnerHTML'> {
  text: string;
  streaming?: boolean;
  interval?: number;
}

/** Coalesces updates within one message. Key the component by message id across streams. */
export const StreamingText = forwardRef<HTMLSpanElement, StreamingTextProps>(
  function StreamingText({ text, streaming = false, interval = 48, className, ...rest }, ref) {
    const [visible, setVisible] = useState(text);
    const latest = useRef(text);
    const delay = Number.isFinite(interval) ? Math.max(0, interval) : 48;
    const pending = streaming && delay > 0 && text !== visible;
    useEffect(() => {
      latest.current = text;
      if (!streaming || delay === 0) setVisible(text);
    }, [text, streaming, delay]);
    useEffect(() => {
      if (!pending) return;
      const timer = setTimeout(() => setVisible(latest.current), delay);
      return () => clearTimeout(timer);
    }, [pending, delay]);
    return (
      <span
        {...rest}
        ref={ref}
        aria-busy={streaming}
        className={cx('ai-streaming-text', className)}
      >
        {pending ? visible : text}
      </span>
    );
  },
);
