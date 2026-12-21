import * as React from 'react';
import { useConfig } from '../theme';
import { useFieldRef, useClientLayoutEffect } from './field';
export interface UploadEntry {
  readonly uid: string;
  readonly file: File;
  readonly status: 'queued' | 'uploading' | 'done' | 'error';
  readonly percent: number;
  readonly response?: unknown;
  readonly error?: unknown;
}
export interface UploadRequest {
  file: File;
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}
export interface UploadProps {
  customRequest: (request: UploadRequest) => Promise<unknown>;
  onChange?: (files: readonly UploadEntry[]) => void;
  onReject?: (file: File, reason: 'limit' | 'validation') => void;
  beforeUpload?: (file: File) => boolean;
  disabled?: boolean;
  multiple?: boolean;
  accept?: string;
  maxCount?: number;
  concurrency?: number;
  label?: string;
}
export function Upload(props: UploadProps) {
  const config = useConfig(),
    zh = config.locale === 'zh-CN';
  const { concurrency = 2, maxCount = Infinity, multiple, disabled, accept, label } = props;
  if (
    !Number.isSafeInteger(concurrency) ||
    concurrency < 1 ||
    !(maxCount === Infinity || (Number.isSafeInteger(maxCount) && maxCount > 0))
  )
    throw RangeError('Upload limits must be positive integers');
  const locked = disabled ?? config.disabled;
  const next = React.useRef(0);
  const queue = React.useRef<UploadEntry[]>([]);
  const running = React.useRef(new Map<string, AbortController>());
  const latest = React.useRef(props);
  const [entries, display] = React.useState<readonly UploadEntry[]>([]);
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
      const controller = new AbortController();
      running.current.set(uid, controller);
      const active = () => running.current.get(uid) === controller;
      update(uid, { status: 'uploading' });
      async function start() {
        let result: Partial<UploadEntry>;
        try {
          if (!active()) return;
          const response = await latest.current.customRequest({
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
        update(uid, result);
        pump();
      }
      void start();
    }
  }
  function cancel(uid: string) {
    const task = running.current.get(uid);
    running.current.delete(uid);
    task?.abort();
  }
  function stop() {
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
    publish([]);
  });
  const status = zh
    ? { queued: '等待', uploading: '上传中', done: '完成', error: '失败' }
    : {
        queued: 'Queued',
        uploading: 'Uploading',
        done: 'Done',
        error: 'Failed',
      };
  return (
    <div className="ai-upload">
      <label>
        {label ?? (zh ? '选择文件' : 'Choose files')}
        <input
          type="file"
          ref={ref}
          disabled={locked}
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = '';
            if (locked) return;
            const list = [...queue.current];
            for (const file of files) {
              if (list.length >= maxCount) {
                props.onReject?.(file, 'limit');
                continue;
              }
              if (props.beforeUpload && !props.beforeUpload(file)) {
                props.onReject?.(file, 'validation');
                continue;
              }
              list.push({
                uid: String(++next.current),
                file,
                status: 'queued',
                percent: 0,
              });
            }
            if (list.length !== queue.current.length) {
              publish(list);
              pump();
            }
          }}
        />
      </label>
      <ul aria-live="polite">
        {entries.map(({ uid, file, status: state, percent }) => (
          <li key={uid}>
            <span>{file.name}</span>
            <span>{status[state]}</span>
            {state === 'uploading' && (
              <progress max={100} value={percent} aria-label={file.name} />
            )}
            {state === 'error' && (
              <button
                type="button"
                disabled={locked}
                onClick={() => {
                  update(uid, {
                    status: 'queued',
                    percent: 0,
                    error: undefined,
                  });
                  pump();
                }}
              >
                {zh ? '重试' : 'Retry'}
              </button>
            )}
            <button
              type="button"
              disabled={locked}
              aria-label={(zh ? '移除 ' : 'Remove ') + file.name}
              onClick={() => {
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
