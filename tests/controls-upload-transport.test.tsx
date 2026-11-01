import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider, Upload, type UploadEntry, type UploadRequestOptions } from '../src';

const a = new File(['proof'], 'a.txt', { type: 'text/plain' });
const b = new File(['next'], 'b.txt', { type: 'text/plain' });
const input = () => screen.getByLabelText('选择文件');
function observe() {
  let entries: readonly UploadEntry[] = [];
  return {
    onChange: (next: readonly UploadEntry[]) => {
      entries = next;
    },
    list: () => entries,
  };
}

function fakeXHR() {
  const sent: Request[] = [];
  class Request {
    upload = { onprogress: (_event: Partial<ProgressEvent>) => {} };
    onload = () => {};
    ontimeout = () => {};
    onerror = () => {};
    onabort = () => {};
    status = 0;
    responseText = '';
    timeout = 0;
    withCredentials = false;
    open = vi.fn();
    setRequestHeader = vi.fn();
    send = vi.fn((_body: FormData) => sent.push(this));
    abort = vi.fn(() => this.onabort());
    reply(status: number, text: string) {
      this.status = status;
      this.responseText = text;
      this.onload();
    }
  }
  vi.stubGlobal('XMLHttpRequest', Request);
  return sent;
}

afterEach(() => vi.unstubAllGlobals());

test('a real loopback XHR sends multipart fields, boundary and file, then parses JSON', async () => {
  const received: {
    method?: string;
    path?: string;
    trace?: string;
    type?: string;
    body: string;
  } = { body: '' };
  const server = createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', location.origin);
    res.setHeader('Access-Control-Allow-Methods', 'PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-Trace');
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
    received.method = req.method;
    received.path = req.url;
    received.trace = String(req.headers['x-trace']);
    received.type = req.headers['content-type'];
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      received.body += chunk;
    });
    req.on('end', () => {
      res.writeHead(201, { 'Content-Type': 'application/json' }).end('{"receipt":42}');
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    const result = observe();
    render(
      <Upload
        action={async (file) => 'http://127.0.0.1:' + port + '/order/' + file.name}
        method="put"
        name="receipt"
        timeout={3500}
        data={async (file) => ({ order: 7, tags: [file.type, 'private'] })}
        headers={{ 'X-Trace': 'local', 'content-TYPE': 'multipart/form-data' }}
        onChange={result.onChange}
      />,
    );
    await userEvent.setup().upload(input(), a);
    await screen.findByText('完成', {}, { timeout: 4000 });
    expect(received).toMatchObject({ method: 'PUT', path: '/order/a.txt', trace: 'local' });
    expect(received.type).toMatch(/^multipart\/form-data; boundary=.+/);
    const boundary = received.type!.split('boundary=')[1];
    expect(received.body.startsWith('--' + boundary + '\r\n')).toBe(true);
    expect(received.body.trimEnd().endsWith('--' + boundary + '--')).toBe(true);
    expect(received.body).toContain('name="order"\r\n\r\n7');
    expect(received.body.match(/name="tags\[\]"/g)).toHaveLength(2);
    expect(received.body).toContain('name="receipt"; filename="a.txt"');
    expect(received.body).toContain('proof');
    expect(result.list()[0]).toMatchObject({
      status: 'done',
      percent: 100,
      response: { receipt: 42 },
    });
  } finally {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  }
});

test('an absent, blank or non-HTTP action never sends a request', async () => {
  const sent = fakeXHR();
  const view = render(<Upload />);
  expect(input()).toBeDisabled();
  expect(input()).toHaveAccessibleDescription('未配置上传方式');
  view.rerender(<Upload action="  " />);
  expect(input()).toBeDisabled();
  view.rerender(<Upload action={async () => 'file:///tmp/unsafe'} />);
  await userEvent.setup().upload(input(), a);
  expect(await screen.findByText('失败')).toBeVisible();
  expect(sent).toHaveLength(0);
});

test('upload progress is bounded and 100% alone is not success; retry renews endpoint', async () => {
  const sent = fakeXHR(),
    user = userEvent.setup(),
    result = observe();
  let attempt = 0;
  render(<Upload action={() => '/proof/' + ++attempt} onChange={result.onChange} />);
  await user.upload(input(), a);
  expect(sent[0].open).toHaveBeenCalledWith('POST', location.origin + '/proof/1', true);
  expect(sent[0].withCredentials).toBe(false);
  expect(sent[0].send.mock.calls[0][0].get('file')).toBeInstanceOf(File);
  const bar = screen.getByRole('progressbar', { name: 'a.txt' });
  act(() => sent[0].upload.onprogress({ lengthComputable: true, loaded: 1, total: 4 }));
  expect(bar).toHaveValue(25);
  act(() => sent[0].upload.onprogress({ lengthComputable: false, loaded: 9, total: 0 }));
  expect(bar).toHaveValue(25);
  act(() => sent[0].upload.onprogress({ lengthComputable: true, loaded: 11, total: 10 }));
  expect(bar).toHaveValue(100);
  expect(result.list()[0].status).toBe('uploading');
  await act(async () => sent[0].reply(503, '{"retry":true}'));
  expect(result.list()[0].error).toMatchObject({ status: 503, response: { retry: true } });
  const uid = result.list()[0].uid;
  await user.click(screen.getByRole('button', { name: '重试 a.txt' }));
  expect(screen.getByLabelText('移除 a.txt')).toHaveFocus();
  expect(sent[1].open).toHaveBeenCalledWith('POST', location.origin + '/proof/2', true);
  await act(async () => {
    sent[0].upload.onprogress({ lengthComputable: true, loaded: 3, total: 4 });
    sent[0].reply(200, 'late');
  });
  expect(result.list()[0]).toMatchObject({
    uid,
    status: 'uploading',
    percent: 0,
    error: undefined,
  });
  await act(async () => sent[1].reply(200, 'accepted'));
  expect(result.list()[0]).toMatchObject({ uid, response: 'accepted', status: 'done' });
});

test('removing a file aborts the socket, keeps queued destinations and restores keyboard focus', async () => {
  const sent = fakeXHR(),
    user = userEvent.setup();
  const view = render(
    <Upload action="/orders/1" multiple concurrency={1} withCredentials timeout={4000} />,
  );
  await user.upload(input(), [a, b]);
  view.rerender(<Upload action="/orders/2" multiple concurrency={1} />);
  await user.click(screen.getByLabelText('移除 a.txt'));
  expect(sent[0].abort).toHaveBeenCalledOnce();
  expect(sent[1].open).toHaveBeenCalledWith('POST', location.origin + '/orders/1', true);
  expect(sent[1]).toMatchObject({ withCredentials: true, timeout: 4000 });
  expect(screen.getByLabelText('移除 b.txt')).toHaveFocus();
  await user.click(screen.getByLabelText('移除 b.txt'));
  expect(input()).toHaveFocus();
  expect(sent[1].abort).toHaveBeenCalledOnce();
  expect(screen.queryByText('失败')).toBeNull();
});

test('network failures and timeouts release the next slot; unmount aborts active XHR', async () => {
  const sent = fakeXHR(),
    result = observe();
  const view = render(
    <Upload action="/proof" multiple concurrency={1} onChange={result.onChange} />,
  );
  await userEvent.setup().upload(input(), [a, b, new File(['c'], 'c.txt')]);
  await act(async () => sent[0].ontimeout());
  await act(async () => sent[1].onerror());
  expect(result.list().map((i) => i.status)).toEqual(['error', 'error', 'uploading']);
  view.unmount();
  expect(sent[2].abort).toHaveBeenCalledOnce();
});

test('custom callback transport overrides XHR and only its first settlement counts', async () => {
  const sent = fakeXHR(),
    result = observe(),
    user = userEvent.setup();
  const abort = vi.fn(),
    callbacks: UploadRequestOptions[] = [];
  render(
    <Upload
      action="/proof"
      name="receipt"
      data={{ order: 99 }}
      customRequest={(options) => {
        callbacks.push(options);
        return { abort };
      }}
      onChange={result.onChange}
      multiple
    />,
  );
  await user.upload(input(), [a, b]);
  expect(callbacks[0]).toMatchObject({
    action: '/proof',
    filename: 'receipt',
    method: 'POST',
    data: { order: 99 },
  });
  act(() => callbacks[0].onProgress({ percent: 52 }));
  expect(result.list()[0].percent).toBe(52);
  await act(async () => {
    callbacks[0].onSuccess({ id: 'abc' });
    callbacks[0].onError(new Error('late'));
    callbacks[0].onProgress(-3);
  });
  expect(result.list()[0]).toMatchObject({
    status: 'done',
    response: { id: 'abc' },
    percent: 100,
  });
  await user.click(screen.getByLabelText('移除 a.txt'));
  expect(abort).not.toHaveBeenCalled();
  await user.click(screen.getByLabelText('移除 b.txt'));
  expect(callbacks[1].signal.aborted).toBe(true);
  expect(abort).toHaveBeenCalledOnce();
  expect(sent).toHaveLength(0);
});

test('a resolver that finishes after reset or removal cannot start the next step', async () => {
  const sent = fakeXHR(),
    user = userEvent.setup();
  let resume!: (url: string) => void;
  const data = vi.fn(() => ({}));
  const view = render(
    <Upload
      action={() =>
        new Promise<string>((resolve) => {
          resume = resolve;
        })
      }
      data={data}
    />,
  );
  await user.upload(input(), a);
  await user.click(screen.getByLabelText('移除 a.txt'));
  await act(async () => resume('/too-late'));
  expect(data).not.toHaveBeenCalled();
  let fields!: (payload: {}) => void;
  view.rerender(
    <form>
      <Upload
        action="/target"
        data={() =>
          new Promise((resolve) => {
            fields = resolve;
          })
        }
      />
      <button type="reset">清空</button>
    </form>,
  );
  await user.upload(input(), b);
  await user.click(screen.getByText('清空'));
  await act(async () => fields({}));
  expect(sent).toHaveLength(0);
});

test('accept, byte limit and rejected validation run before transport without reserving slots', async () => {
  const sent = fakeXHR(),
    reject = vi.fn();
  const before = vi.fn(async (file: File) => {
    if (file === a) throw new Error('invalid');
    return true;
  });
  render(
    <Upload
      action="/proof"
      multiple
      maxCount={1}
      maxSize={5}
      accept=".PDF, text/plain, image/*"
      beforeUpload={before}
      onReject={reject}
    />,
  );
  const other = new File(['x'], 'x.zip'),
    big = new File(['123456'], 'big.pdf'),
    good = new File(['1'], 'pass.PDF');
  fireEvent.change(input(), { target: { files: [other, big, a, good, b] } });
  await screen.findByText('上传中');
  expect(reject.mock.calls).toEqual([
    [other, 'validation'],
    [big, 'validation'],
    [a, 'validation'],
    [b, 'limit'],
  ]);
  expect(before).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('status')).toHaveTextContent('b.txt · 已达数量上限');
  expect(sent).toHaveLength(1);
  expect((sent[0].send.mock.calls[0][0].get('file') as File).name).toBe(good.name);
});

test('pending validation cannot outlive a reset or overwrite a later selection', async () => {
  const sent = fakeXHR(),
    user = userEvent.setup();
  let finish!: (valid: boolean) => void;
  const view = render(
    <form>
      <Upload
        action="/proof"
        beforeUpload={(file) =>
          file === a
            ? new Promise<boolean>((resolve) => {
                finish = resolve;
              })
            : true
        }
      />
      <button type="reset">重置</button>
    </form>,
  );
  await user.upload(input(), a);
  expect(screen.getByRole('status')).toHaveTextContent('正在校验文件');
  await user.upload(input(), b);
  expect(sent).toHaveLength(0);
  await user.click(screen.getByText('重置'));
  await user.upload(input(), b);
  await act(async () => finish(true));
  expect(sent).toHaveLength(1);
  expect(screen.queryByText('a.txt')).toBeNull();
  view.unmount();
});

test('English labels report failures and wildcard MIME types accept valid files', async () => {
  const request = vi.fn(async () => {
    throw new Error('refused');
  });
  render(
    <ConfigProvider locale="en-US">
      <Upload accept="image/*" customRequest={request} />
    </ConfigProvider>,
  );
  await userEvent
    .setup()
    .upload(
      screen.getByLabelText('Choose files'),
      new File(['1'], 'photo.png', { type: 'image/png' }),
    );
  expect(await screen.findByRole('button', { name: 'Retry photo.png' })).toBeVisible();
});

test('failure retry uses a new signal but the original static fields and headers', async () => {
  const sent = fakeXHR(),
    user = userEvent.setup(),
    tags = ['a'];
  const headers = { 'X-Order': 'first' };
  const signals: AbortSignal[] = [];
  render(
    <Upload
      headers={headers}
      data={{ tags }}
      action={(_file, signal) => {
        signals.push(signal);
        return '/proof';
      }}
    />,
  );
  await user.upload(input(), a);
  await act(async () => sent[0].reply(401, 'denied'));
  headers['X-Order'] = 'second';
  tags.push('b');
  await user.click(screen.getByLabelText('重试 a.txt'));
  expect(signals[1]).not.toBe(signals[0]);
  expect(sent[1].setRequestHeader).toHaveBeenCalledWith('X-Order', 'first');
  expect(sent[1].send.mock.calls[0][0].getAll('tags[]')).toEqual(['a']);
  await user.click(screen.getByLabelText('移除 a.txt'));
  expect(signals[1].aborted).toBe(true);
});

test('serial async checks keep the first eligible file across separate dialogs', async () => {
  const sent = fakeXHR(),
    user = userEvent.setup(),
    reject = vi.fn();
  let resume!: (valid: boolean) => void;
  render(
    <Upload
      maxCount={1}
      action="/proof"
      beforeUpload={() =>
        new Promise<boolean>((resolve) => {
          resume = resolve;
        })
      }
      onReject={reject}
    />,
  );
  await user.upload(input(), a);
  await user.upload(input(), b);
  expect(sent).toHaveLength(0);
  await act(async () => resume(true));
  expect(sent).toHaveLength(1);
  expect(reject.mock.calls).toEqual([[b, 'limit']]);
  expect(screen.getByLabelText('移除 a.txt')).toBeVisible();
});

test('a thrown callback adapter fails safely, and a fresh callback can complete the retry', async () => {
  const user = userEvent.setup(),
    result = observe();
  let count = 0;
  render(
    <Upload
      customRequest={({ onError, onSuccess }) => {
        if (++count === 1) throw new Error('adapter failed');
        onSuccess('done');
        onError(new Error('late failure'));
      }}
      onChange={result.onChange}
    />,
  );
  await user.upload(input(), a);
  expect(result.list()[0].error).toEqual(new Error('adapter failed'));
  await user.click(screen.getByRole('button', { name: '重试 a.txt' }));
  expect(result.list()[0]).toMatchObject({ status: 'done', response: 'done', error: undefined });
});
