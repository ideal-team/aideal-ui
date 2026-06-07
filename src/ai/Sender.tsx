import { useConfig } from '../theme';
import { forwardRef, useRef, useState, type TextareaHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../cx';

export interface SenderProps
  extends Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    'onChange' | 'onSubmit' | 'value' | 'defaultValue' | 'children'
  > {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSubmit: (value: string) => void;
  onCancel?: () => void;
  loading?: boolean;
  submitType?: 'enter' | 'shiftEnter' | 'button';
  sendLabel?: string;
  stopLabel?: string;
  header?: ReactNode;
  footer?: ReactNode;
  rootClassName?: string;
}

/** Loading blocks new sends but leaves the next draft editable. Owners decide when to clear it. */
export const Sender = forwardRef<HTMLTextAreaElement, SenderProps>(function Sender(
  {
    value,
    defaultValue = '',
    onSubmit,
    onChange,
    onCancel,
    loading = false,
    submitType = 'enter',
    sendLabel,
    stopLabel,
    disabled: ownDisabled,
    readOnly,
    header,
    footer,
    rootClassName,
    onKeyDown,
    onCompositionStart,
    onCompositionEnd,
    onBlur,
    'aria-label': label,
    ...rest
  },
  ref,
) {
  const config = useConfig();
  const en = config.locale === 'en-US';
  const disabled = ownDisabled ?? config.disabled;
  const [local, setLocal] = useState(defaultValue);
  const composing = useRef(false);
  const draft = value ?? local;
  const canSend = !loading && !disabled && !readOnly && draft.trim().length > 0;
  function send() {
    if (canSend && !composing.current) onSubmit(draft);
  }
  return (
    <div className={cx('ai-sender', rootClassName)}>
      {header}
      <textarea
        rows={3}
        {...rest}
        ref={ref}
        aria-label={label ?? (en ? 'Message' : '消息')}
        disabled={disabled}
        readOnly={readOnly}
        value={draft}
        onChange={(event) => {
          if (value === undefined) setLocal(event.target.value);
          onChange?.(event.target.value);
        }}
        onCompositionStart={(event) => {
          composing.current = true;
          onCompositionStart?.(event);
        }}
        onCompositionEnd={(event) => {
          composing.current = false;
          onCompositionEnd?.(event);
        }}
        onBlur={(event) => {
          composing.current = false;
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            event.defaultPrevented ||
            event.key !== 'Enter' ||
            composing.current ||
            event.nativeEvent.isComposing ||
            event.keyCode === 229 ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            submitType === 'button' ||
            event.shiftKey !== (submitType === 'shiftEnter') ||
            !canSend
          )
            return;
          event.preventDefault();
          if (!event.repeat) send();
        }}
      />
      <div className="ai-sender-actions">
        <div>{footer}</div>
        {loading ? (
          <button type="button" disabled={disabled || !onCancel} onClick={onCancel}>
            {stopLabel ?? (en ? 'Stop generating' : '停止生成')}
          </button>
        ) : (
          <button type="button" disabled={!canSend} onClick={send}>
            {sendLabel ?? (en ? 'Send' : '发送')}
          </button>
        )}
      </div>
    </div>
  );
});

export interface AttachmentRejection {
  file: File;
  reason: 'size' | 'count';
}

export interface AttachmentsProps {
  items: readonly File[];
  onChange: (files: File[]) => void;
  onReject?: (rejected: AttachmentRejection[]) => void;
  /** A hint to the file chooser. Not a content or MIME check. */
  accept?: string;
  maxCount?: number;
  maxBytes?: number;
  disabled?: boolean;
  label?: string;
  removeLabel?: string;
  className?: string;
}

export const Attachments = forwardRef<HTMLInputElement, AttachmentsProps>(function Attachments(
  {
    items,
    onChange,
    onReject,
    accept,
    maxCount = Infinity,
    maxBytes = Infinity,
    disabled: ownDisabled,
    label,
    removeLabel: remove,
    className,
  },
  ref,
) {
  const config = useConfig();
  const en = config.locale === 'en-US';
  const disabled = ownDisabled ?? config.disabled;
  const removeLabel = remove ?? (en ? 'Remove' : '移除');
  return (
    <div className={cx('ai-attachments', className)}>
      <label>
        {label ?? (en ? 'Add attachments' : '添加附件')}
        <input
          type="file"
          ref={ref}
          accept={accept}
          multiple={maxCount > 1}
          disabled={disabled}
          onChange={(event) => {
            const input = event.currentTarget;
            const selected = Array.from(input.files ?? []);
            input.value = '';
            const next = [...items];
            const rejected: AttachmentRejection[] = [];
            for (const file of selected) {
              if (file.size > maxBytes) rejected.push({ file, reason: 'size' });
              else if (next.length >= Math.floor(maxCount))
                rejected.push({ file, reason: 'count' });
              else next.push(file);
            }
            if (next.length !== items.length) onChange(next);
            if (rejected.length) onReject?.(rejected);
          }}
        />
      </label>
      {items.length > 0 && (
        <ul>
          {items.map((file, index) => (
            <li key={index}>
              <bdi>{file.name}</bdi>
              <button
                type="button"
                disabled={disabled}
                aria-label={removeLabel + ' ' + file.name + ' (' + (index + 1) + ')'}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                {removeLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
