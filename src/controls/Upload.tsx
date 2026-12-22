import * as React from 'react';
import { useConfig } from '../theme';
import { useFieldRef, useClientLayoutEffect } from './field';
import { snapshot, transfer, type UploadTransport } from './uploadTransport';

export type {
  UploadData,
  UploadRequest,
  UploadRequestOptions,
  UploadTransport,
} from './uploadTransport';

export interface UploadEntry {
  readonly uid: string;
  readonly file: File;
  readonly status: 'queued' | 'uploading' | 'done' | 'error';
  readonly percent: number;
  readonly response?: unknown;
  readonly error?: unknown;
}

export interface UploadProps extends UploadTransport {
  /** Read-only snapshot, including progress and failed entries retained for retry. */
  onChange?: (files: readonly UploadEntry[]) => void;
  onReject?: (file: File, reason: 'limit' | 'validation') => void;
  /** False, a thrown error or a rejected promise keeps the file out of the queue. */
  beforeUpload?: (file: File) => boolean | Promise<boolean>;
  disabled?: boolean;
  multiple?: boolean;
  /** Comma-separated extensions or MIME types. Supports wildcard subtypes. */
  accept?: string;
  /** Maximum bytes per file. */
  maxSize?: number;
  /** Includes failed and completed files until removed. */
  maxCount?: number;
  /** Maximum number of active requests, defaults to two. */
  concurrency?: number;
  label?: string;
}

function accepts(file: File, accept?: string) {
  if (!accept?.trim()) return true;
  return accept
    .toLowerCase()
    .split(',')
    .some((value) => {
      const rule = value.trim();
      if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
      if (rule === '*/*' || rule === '*') return true;
      const type = file.type.toLowerCase();
      return rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : !!type && type === rule;
    });
}

export function Upload(props: UploadProps) {
  const config = useConfig(),
    zh = config.locale === 'zh-CN';
  const {
    concurrency = 2,
    maxCount = Infinity,
    maxSize = Infinity,
    multiple,
    disabled,
    accept,
    label,
    beforeUpload,
    onReject,
    action,
    customRequest,
    timeout = 0,
  } = props;
  if (
    !Number.isSafeInteger(concurrency) ||
    concurrency < 1 ||
    !(maxCount === Infinity || (Number.isSafeInteger(maxCount) && maxCount > 0)) ||
    !(maxSize === Infinity || (Number.isSafeInteger(maxSize) && maxSize >= 0)) ||
    !Number.isInteger(timeout) ||
    timeout < 0 ||
    timeout > 0xffffffff
  )
    throw RangeError('Invalid Upload limits or timeout');

  const locked = disabled ?? config.disabled;
  const configured = !!customRequest || typeof action === 'function' || !!action?.trim();
  const next = React.useRef(0);
  const queue = React.useRef<UploadEntry[]>([]);
  const running = React.useRef(new Map<string, AbortController>());
  const requests = React.useRef(new Map<string, UploadTransport>());
  const generation = React.useRef(0);
  const validation = React.useRef<Promise<void> | null>(null);
  const latest = React.useRef(props);
  const [entries, display] = React.useState<readonly UploadEntry[]>([]);
  const [notice, announce] = React.useState('');
  const [checking, setChecking] = React.useState(false);
  const hint = React.useId();
  const removeButtons = React.useRef(new Map<string, HTMLButtonElement>());

  function publish(list: UploadEntry[]) {
    queue.current = list;
    display(list);
    latest.current.onChange?.(list);
  }
  function update(id: string, change: Partial<UploadEntry>) {
    publish(queue.current.map((entry) => (entry.uid === id ? { ...entry, ...change } : entry)));
  }
  function pump() {
    while (running.current.size < (latest.current.concurrency ?? 2)) {
      const item = queue.current.find((x) => x.status === 'queued');
      if (!item) return;
      const { uid, file } = item;
      const request = requests.current.get(uid);
      if (!request) return;
      const controller = new AbortController();
      running.current.set(uid, controller);
      const active = () => running.current.get(uid) === controller;
      update(uid, { status: 'uploading' });
      async function start(request: UploadTransport) {
        let result: Partial<UploadEntry>;
        try {
          if (!active()) return;
          const response = await transfer(request, {
            file,
            signal: controller.signal,
            onProgress: (percent) => {
              if (active() && Number.isFinite(percent))
                update(uid, { percent: Math.min(100, Math.max(0, percent)) });
            },
          });
          result = { status: 'done', percent: 100, response };
        } catch (error) {
          result = { status: 'error', error };
        }
        if (!active()) return;
        running.current.delete(uid);
        if (result.status === 'done') requests.current.delete(uid);
        update(uid, result);
        pump();
      }
      void start(request);
    }
  }
  function cancel(uid: string) {
    const task = running.current.get(uid);
    running.current.delete(uid);
    requests.current.delete(uid);
    task?.abort();
  }
  function stop() {
    generation.current++;
    validation.current = null;
    requests.current.clear();
    for (const key of Array.from(running.current.keys())) cancel(key);
  }
  useClientLayoutEffect(() => {
    latest.current = props;
  });
  React.useEffect(() => {
    pump();
  }, [concurrency]);
  useClientLayoutEffect(() => stop, []);
  const ref = useFieldRef<HTMLInputElement>(null, () => {
    stop();
    setChecking(false);
    announce('');
    publish([]);
  });

  function select(files: File[]) {
    if (locked || !configured || !files.length) return;
    const transport = snapshot(props);
    const token = generation.current;
    const current = () => generation.current === token;
    // Preserve selection order across separate dialogs even when validation is asynchronous.
    const previous = validation.current;
    async function collect() {
      if (previous) await previous;
      const accepted: UploadEntry[] = [];
      const rejected: string[] = [];
      for (const file of files) {
        if (!current()) return;
        const full = queue.current.length + accepted.length >= maxCount;
        let message = '';
        if (full) message = zh ? '已达数量上限' : 'File limit reached';
        else if (file.size > maxSize)
          message = (zh ? '文件大小超过 ' : 'File exceeds ') + maxSize + ' B';
        else if (!accepts(file, accept))
          message = (zh ? '请选择以下类型的文件 ' : 'Accepted file types ') + accept;
        else if (beforeUpload) {
          let valid = false;
          try {
            valid = await beforeUpload(file);
          } catch {
            valid = false;
          }
          if (!current()) return;
          if (!valid) message = zh ? '文件未通过校验' : 'File validation failed';
        }
        if (message) {
          rejected.push(file.name + ' · ' + message);
          onReject?.(file, full ? 'limit' : 'validation');
          continue;
        }
        accepted.push({ uid: String(++next.current), file, status: 'queued', percent: 0 });
      }
      if (!current()) return;
      announce(rejected.join(' / '));
      if (!accepted.length) return;
      // Do not redirect already selected files when the parent changes endpoints.
      for (const item of accepted) requests.current.set(item.uid, transport);
      publish([...queue.current, ...accepted]);
      pump();
    }
    setChecking(true);
    const task = collect().finally(() => {
      if (current() && validation.current === task) {
        validation.current = null;
        setChecking(false);
      }
    });
    validation.current = task;
  }

  const status = zh
    ? { queued: '等待', uploading: '上传中', done: '完成', error: '失败' }
    : { queued: 'Queued', uploading: 'Uploading', done: 'Done', error: 'Failed' };
  return (
    <div className="ai-upload">
      <label>
        {label ?? (zh ? '选择文件' : 'Choose files')}
        <input
          type="file"
          ref={ref}
          disabled={locked || !configured}
          aria-describedby={hint}
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = '';
            select(files);
          }}
        />
      </label>
      <div
        id={hint}
        role="status"
        className="ai-upload-notice"
        data-rejected={(!!notice && !checking) || undefined}
      >
        {!configured
          ? zh
            ? '未配置上传方式'
            : 'Upload is not configured'
          : checking
            ? zh
              ? '正在校验文件'
              : 'Validating files'
            : notice}
      </div>
      <ul aria-live="polite" aria-label={zh ? '上传列表' : 'Uploads'}>
        {entries.map(({ uid, file, status: state, percent }, index) => (
          <li key={uid} data-status={state} aria-atomic="true">
            <span>{file.name}</span>
            <span>{status[state]}</span>
            {state === 'uploading' && (
              <progress max={100} value={percent} aria-label={file.name} />
            )}
            {state === 'error' && (
              <button
                type="button"
                disabled={locked}
                aria-label={(zh ? '重试 ' : 'Retry ') + file.name}
                onClick={() => {
                  removeButtons.current.get(uid)?.focus();
                  update(uid, { status: 'queued', percent: 0, error: undefined });
                  pump();
                }}
              >
                {zh ? '重试' : 'Retry'}
              </button>
            )}
            <button
              type="button"
              disabled={locked}
              ref={(button) => {
                if (button) removeButtons.current.set(uid, button);
                else removeButtons.current.delete(uid);
              }}
              aria-label={(zh ? '移除 ' : 'Remove ') + file.name}
              onClick={() => {
                const neighbour = entries[index + 1] ?? entries[index - 1];
                (neighbour ? removeButtons.current.get(neighbour.uid) : ref.current)?.focus();
                cancel(uid);
                publish(queue.current.filter((x) => x.uid !== uid));
                pump();
              }}
            >
              {zh ? '移除' : 'Remove'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
