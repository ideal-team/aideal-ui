import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { parseEnv } from 'node:util';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { promptFor } from './ai-prompt.mjs';
import { pickMessages, parsePicks } from './model-pick.mjs';
import { streamModel } from './model-stream.mjs';

const root = new URL('../', import.meta.url);
const localFile = new URL('.env.local', root);
const readEnv = (file) => parseEnv(readFileSync(file, 'utf8'));

export function settings(
  env = process.env,
  local = existsSync(localFile) ? readEnv(localFile) : {},
) {
  const file = env.AIDEAL_MODEL_ENV || local.AIDEAL_MODEL_ENV;
  const source = file ? readEnv(file) : local;
  const apiKey = (env.SILICONFLOW_API_KEY || source.SILICONFLOW_API_KEY || '').trim();
  const model = env.DEFAULT_MODEL || source.DEFAULT_MODEL || 'deepseek-ai/DeepSeek-V3';
  const baseUrl = (
    env.SILICONFLOW_BASE_URL ||
    source.SILICONFLOW_BASE_URL ||
    'https://api.siliconflow.cn/v1'
  ).replace(/\/+$/, '');
  if (
    baseUrl !== 'https://api.siliconflow.cn/v1' ||
    !/^[A-Za-z0-9._:/-]{1,128}$/.test(model) ||
    (apiKey && model.includes(apiKey))
  ) {
    throw new Error('请检查 SILICONFLOW_BASE_URL 和 DEFAULT_MODEL。');
  }
  return { apiKey, model, baseUrl };
}

const types = {
  '/': 'text/html',
  '/index.html': 'text/html',
  '/llms.txt': 'text/plain',
  '/llms-full.txt': 'text/plain',
  '/components.json': 'application/json',
  '/coverage.json': 'application/json',
};
const errors = {
  AUTH: '模型鉴权失败，请检查服务端密钥和模型权限。',
  RATE_LIMIT: '模型调用已限流，请稍后再试。',
  TRUNCATED: '输出未完成，请缩小需求范围后再试。',
  EMPTY: '模型没有返回内容，请重试。',
  UPSTREAM: '模型请求失败，请检查网络、模型名称或服务额度。',
  CHECK: '未能完成类型检查，请在项目里复核这段代码。',
};

function verify(code, component, signal) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./check-generated.mjs', import.meta.url), {
      workerData: { kind: 'check-tsx', code, component },
      execArgv: [],
      env: {},
      resourceLimits: { maxOldGenerationSizeMb: 256, stackSizeMb: 4 },
    });
    const fail = () => reject(Object.assign(new Error(), { code: 'CHECK' }));
    const timer = setTimeout(() => worker.terminate(), 15000);
    const stop = () => worker.terminate();
    signal.addEventListener('abort', stop, { once: true });
    let complete = false;
    worker.once('message', (result) => {
      complete = true;
      resolve(result);
    });
    worker.once('error', fail);
    worker.once('exit', () => {
      signal.removeEventListener('abort', stop);
      clearTimeout(timer);
      if (!complete) fail();
    });
  });
}

function messagesFor(catalog, component, task) {
  return [
    {
      role: 'system',
      content: [
        '请实现一个符合用户需求的 React 19 组件。只输出一个完整的 TSX 文件，直接使用选定组件的 JSX 标签，默认导出可直接渲染的同步函数组件。',
        '调用方只写 <Demo />。请在组件内部提供示例数据和回调，默认导出的组件不能依赖必填属性。',
        '只能从 react、aideal-ui 和 aideal-ui/style.css 静态导入。不要引入其他库，不要使用 any、declare、编译器忽略指令或 as const 以外的类型断言。',
        '使用内置的虚拟示例数据。禁止网络请求、访问凭据、执行动态代码。不要输出 Markdown、解释或测试报告。',
        '按下方组件资料选择一个匹配的重载。未列出的 API 不要猜测。',
      ].join('\n'),
    },
    { role: 'user', content: promptFor(catalog.version, component, task) },
  ];
}

async function payload(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 8192) {
      req.resume();
      return null;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

export function createAiServer(config, stream = streamModel) {
  const read = (name) => readFileSync(new URL('docs-dist/' + name, root), 'utf8');
  const catalog = JSON.parse(read('components.json'));
  const components = catalog.exports.filter((item) => item.kind === 'component');
  const html = read('index.html');
  const assets = new Map(
    Object.keys(types)
      .filter((key) => types[key] !== 'text/html')
      .map((path) => [path, read(path.slice(1))]),
  );
  const home = config.apiKey
    ? html.replace('</head>', '<meta name="aideal-model" content="' + config.model + '"></head>')
    : html;
  let active = 0;
  let calls = [];
  const server = createServer({ requestTimeout: 15000 }, async (req, res) => {
    const send = (status, data) =>
      res
        .writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
        .end(JSON.stringify(data));
    const fail = (status, error) => send(status, { error });
    const host = '127.0.0.1:' + server.address().port;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "frame-ancestors 'none'; connect-src 'self'; base-uri 'none'",
    );
    if (req.headers.host !== host) return fail(403, '请使用终端输出的本地地址。');
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && Object.hasOwn(types, path)) {
      return res
        .writeHead(200, { 'Content-Type': types[path] + '; charset=utf-8' })
        .end(assets.get(path) ?? home);
    }
    const recommend = path === '/api/recommend';
    if (req.method !== 'POST' || (!recommend && path !== '/api/generate'))
      return fail(404, '未找到接口。');
    if (
      req.headers.origin !== 'http://' + host ||
      req.headers['content-type']?.split(';')[0].trim() !== 'application/json'
    )
      return fail(403, '仅支持本机官网发起的 JSON 请求。');
    if (!config.apiKey) return fail(503, '未配置本机模型密钥。');
    const input = await payload(req).catch(() => null);
    const task = typeof input?.task === 'string' && input.task.trim();
    const component = components.find((item) => item.name === input?.component);
    if (
      !task ||
      task.length > 1000 ||
      (!recommend && !component) ||
      Object.keys(input).length !== (recommend ? 1 : 2)
    )
      return fail(400, '请检查组件名和需求，最多输入 1000 个字符。');
    if (res.destroyed) return;
    calls = calls.filter((t) => t > Date.now() - 60000);
    if (active >= 2 || calls.length >= 12) return fail(429, errors.RATE_LIMIT);
    calls.push(Date.now());
    active++;
    const client = new AbortController();
    res.on('close', () => client.abort());
    const signal = AbortSignal.any([client.signal, AbortSignal.timeout(120000)]);
    const line = (data) => res.write(JSON.stringify(data) + '\n');
    try {
      const messages = recommend
        ? pickMessages(components, task)
        : messagesFor(catalog, component, task);
      let code = '';
      for await (const delta of stream({
        ...config,
        messages,
        signal,
        maxTokens: recommend ? 384 : 2048,
      })) {
        signal.throwIfAborted();
        code += delta;
        if (code.length > (recommend ? 8192 : 32768))
          throw Object.assign(new Error(), { code: 'TRUNCATED' });
        if (!recommend) {
          if (!res.headersSent)
            res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
          line({ delta });
        }
      }
      signal.throwIfAborted();
      if (recommend) return send(200, { picks: parsePicks(code, components) });
      const result = await verify(code, component.name, signal);
      signal.throwIfAborted();
      line({ done: true, ...result });
      res.end();
    } catch (error) {
      if (res.destroyed) return;
      const message = signal.aborted
        ? '请求超时，请缩短需求后重试。'
        : errors[error.code] || errors.UPSTREAM;
      if (!res.headersSent) return fail(error.code === 'RATE_LIMIT' ? 429 : 502, message);
      line({ error: message });
      res.end();
    } finally {
      active--;
    }
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const config = settings();
    const server = createAiServer(config);
    server.on('error', () => {
      console.error('本地服务无法启动，请检查端口是否被占用。');
      process.exitCode = 1;
    });
    server.listen(Number(process.env.AIDEAL_PORT || 5194), '127.0.0.1', () => {
      console.log('http://127.0.0.1:' + server.address().port + '/#/ai');
      console.log(
        config.apiKey ? '模型已配置 · ' + config.model : '离线模式。请在 .env.local 中配置模型。',
      );
    });
  } catch {
    console.error('请确认已运行 pnpm docs:build，并检查本地模型配置文件与硅基流动地址。');
    process.exitCode = 1;
  }
}
