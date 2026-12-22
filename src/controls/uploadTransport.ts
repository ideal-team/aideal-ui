type Field = string | number | boolean | Blob;
export interface UploadData {
  readonly [key: string]: Field | readonly Field[];
}
type Method = 'POST' | 'PUT' | 'PATCH';

export interface UploadRequest {
  file: File;
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}

/** Resolved once per attempt, including retries. */
export interface UploadRequestOptions extends UploadRequest {
  action?: string;
  filename: string;
  method: Method;
  headers: Readonly<Record<string, string>>;
  data: UploadData;
  withCredentials: boolean;
  timeout: number;
  onProgress: (progress: number | { percent: number }) => void;
  onSuccess: (response?: unknown) => void;
  onError: (error: unknown) => void;
}

export interface UploadTransport {
  /** Explicit HTTP(S) endpoint or resolver. No default destination. */
  action?: string | ((file: File, signal: AbortSignal) => string | Promise<string>);
  /** Overrides XHR. Resolve a Promise or invoke onSuccess/onError and optionally return abort. */
  customRequest?: (options: UploadRequestOptions) => Promise<unknown> | { abort(): void } | void;
  /** Multipart file field. Defaults to "file". */
  name?: string;
  /** Multipart form upload using POST by default. PUT and PATCH also use FormData. */
  method?: 'POST' | 'PUT' | 'PATCH' | 'post' | 'put' | 'patch';
  /** Extra string, number, boolean or Blob fields. Arrays append one key[] per value. */
  data?: UploadData | ((file: File, signal: AbortSignal) => UploadData | Promise<UploadData>);
  /** The browser supplies the multipart Content-Type and boundary. */
  headers?: Readonly<Record<string, string>>;
  /** Opt in to cross-origin credentials. Defaults to false. */
  withCredentials?: boolean;
  /** XHR timeout in milliseconds. Zero disables the timer. */
  timeout?: number;
}

// Capture options when files are selected. Keep functions for per-attempt resolution.
export function snapshot(config: UploadTransport): UploadTransport {
  const { action, customRequest, method, name, headers, withCredentials, timeout, data } = config;
  return {
    action,
    customRequest,
    method,
    name,
    withCredentials,
    timeout,
    headers: { ...headers },
    data:
      typeof data === 'function'
        ? data
        : Object.fromEntries(
            Object.entries(data ?? {}).map(([key, value]) => [
              key,
              Array.isArray(value) ? [...value] : value,
            ]),
          ),
  };
}

function decode(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function xhrRequest(options: UploadRequestOptions) {
  const { file, action, method, headers, data, filename, onProgress, onError, onSuccess } =
    options;
  if (!action?.trim() || action.trim().startsWith('#')) throw new Error('Missing upload action');
  const url = new URL(action, document.baseURI);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw new Error('Invalid upload action');
  if (!['POST', 'PUT', 'PATCH'].includes(method) || !filename.trim())
    throw new Error('Invalid upload method or field');

  const body = new FormData();
  for (const [key, field] of Object.entries(data)) {
    const array = Array.isArray(field);
    for (const value of array ? field : [field])
      body.append(array ? key + '[]' : key, value instanceof Blob ? value : String(value));
  }
  body.append(filename, file, file.name);
  const xhr = new XMLHttpRequest();
  xhr.upload.onprogress = (event) => {
    if (event.lengthComputable && event.total > 0) onProgress((event.loaded / event.total) * 100);
  };
  const fail = (message: string, response?: unknown) =>
    onError(Object.assign(new Error(message), { status: xhr.status, response }));
  xhr.onerror = () => fail('Upload network error');
  xhr.ontimeout = () => fail('Upload timed out');
  xhr.onabort = () => fail('Upload aborted');
  xhr.onload = () => {
    const response = decode(xhr.responseText);
    if (xhr.status >= 200 && xhr.status < 300) onSuccess(response);
    else fail('Upload HTTP ' + xhr.status, response);
  };
  xhr.open(method, url.href, true);
  xhr.timeout = options.timeout;
  xhr.withCredentials = options.withCredentials;
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== 'content-type') xhr.setRequestHeader(key, value);
  }
  xhr.send(body);
  return { abort: () => xhr.abort() };
}

export async function transfer(
  config: UploadTransport,
  { file, signal, onProgress }: UploadRequest,
): Promise<unknown> {
  const { action, data, customRequest = xhrRequest } = config;
  const endpoint = typeof action === 'function' ? await action(file, signal) : action;
  if (signal.aborted) return;
  const fields = typeof data === 'function' ? await data(file, signal) : data;
  if (signal.aborted) return;
  return new Promise((resolve, reject) => {
    let finished = false;
    let handle: { abort(): void } | undefined;
    function settle(complete: (value: unknown) => void, value?: unknown) {
      if (finished) return;
      finished = true;
      signal.removeEventListener('abort', cancel);
      complete(value);
    }
    function cancel() {
      settle(reject, signal.reason);
      handle?.abort();
    }
    const onSuccess = (value?: unknown) => settle(resolve, value);
    const onError = (error: unknown) => settle(reject, error);
    signal.addEventListener('abort', cancel, { once: true });
    try {
      const result = customRequest({
        file,
        signal,
        action: endpoint,
        method: (config.method ?? 'POST').toUpperCase() as Method,
        filename: config.name ?? 'file',
        headers: config.headers ?? {},
        data: fields ?? {},
        timeout: config.timeout ?? 0,
        withCredentials: config.withCredentials ?? false,
        onProgress(progress) {
          if (!finished) onProgress(typeof progress === 'number' ? progress : progress.percent);
        },
        onSuccess,
        onError,
      });
      if (result && 'then' in result) result.then(onSuccess, onError);
      else if (result) {
        handle = result;
        if (signal.aborted) handle.abort();
      }
    } catch (error) {
      onError(error);
    }
  });
}
